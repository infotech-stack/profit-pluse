// app/api/driver/assignments/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
const JWT_SECRET = process.env.DRIVER_JWT_SECRET!;

export async function GET(request: NextRequest) {
  try {
    // 1. Authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Authorization header is required' },
        { status: 401 }
      );
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
    if (!decoded || !decoded.driver_id) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const driverId = decoded.driver_id;

    // 2. Get all assignments for this driver
    const { data: assignments, error: assignmentsError } = await supabase
      .from('driver_assignments')
      .select('*')
      .eq('driver_id', driverId)
      .order('assigned_at', { ascending: false });

    if (assignmentsError) {
      console.error('Assignments error:', assignmentsError);
      throw assignmentsError;
    }

    if (!assignments || assignments.length === 0) {
      return NextResponse.json({
        success: true,
        active_assignments: [],
        completed_deliveries: [],
        statistics: {
          total: 0,
          delivered: 0,
          pending: 0,
          in_progress: 0
        }
      });
    }

    // 3. Separate into active and completed
    const activeAssignments = assignments.filter(
      assignment => ['assigned', 'accepted', 'picked_up', 'out_for_delivery'].includes(assignment.status)
    );

    const completedAssignments = assignments
      .filter(assignment => ['delivered', 'cancelled', 'failed'].includes(assignment.status))
      .slice(0, 10);

    // 4. Fetch order details with order_items and products for active assignments
    const activeWithDetails = await Promise.all(
      activeAssignments.map(async (assignment) => {
        try {
          // Get order details with order_items and product information
          const { data: order, error: orderError } = await supabase
            .from('orders')
            .select(`
              *,
              order_items (
                id,
                product_id,
                quantity,
                unit_price,
                total_price,
                created_at,
                product_details:products (
                  product_name,
                  sku,
                  category,
                  description,
                  price,
                  product_status,
                  stock_quantity
                )
              )
            `)
            .eq('id', assignment.order_id)
            .single();

          if (orderError || !order) {
            console.error(`Error fetching order ${assignment.order_id}:`, orderError);
            return {
              ...assignment,
              order: null,
              address: null,
              user: null
            };
          }

          // Process order items to match the admin API format
          const processedOrderItems = (order.order_items || []).map((item: any) => {
            const productDetails = item.product_details || item.products;
            
            return {
              id: item.id,
              product_id: item.product_id,
              quantity: item.quantity,
              unit_price: item.unit_price,
              total_price: item.total_price,
              created_at: item.created_at,
              product_details: productDetails ? {
                name: productDetails.product_name,
                sku: productDetails.sku,
                category: productDetails.category,
                description: productDetails.description,
                price: productDetails.price,
                status: productDetails.product_status,
                stock: productDetails.stock_quantity
              } : null
            };
          });

          // Get address details if available
          let address = null;
          if (order.shipping_address_id) {
            const { data: addressData, error: addressError } = await supabase
              .from('addresses')
              .select('*')
              .eq('id', order.shipping_address_id)
              .single();
            
            if (!addressError) {
              address = addressData;
            }
          }

          // Get user details if available
          let user = null;
          if (order.user_id) {
            // First try to get from users table
            const { data: userData, error: userError } = await supabase
              .from('users')
              .select('email, phone, full_name')
              .eq('id', order.user_id)
              .single();
            
            if (!userError && userData) {
              user = userData;
            } else {
              // Fallback to auth.users
              try {
                const { data: authUser } = await supabase.auth.admin.getUserById(order.user_id);
                if (authUser && authUser.user) {
                  user = {
                    email: authUser.user.email || 'No email',
                    phone: authUser.user.user_metadata?.phone || 'No phone',
                    full_name: authUser.user.user_metadata?.full_name || 
                              authUser.user.user_metadata?.name || 
                              'Unknown Customer'
                  };
                }
              } catch (authError) {
                console.error('Error fetching auth user:', authError);
              }
            }
          }

          // Calculate total items
          const totalItems = processedOrderItems.reduce((sum: number, item: any) => 
            sum + (item.quantity || 0), 0
          );

          return {
            ...assignment,
            order: {
              id: order.id,
              order_number: order.order_number,
              total_amount: order.total_amount,
              status: order.status,
              created_at: order.created_at,
              estimated_delivery_time: order.estimated_delivery_time,
              shipping_address_id: order.shipping_address_id,
              order_items: processedOrderItems,
              total_items: totalItems
              // Removed product_name from here to avoid duplication
            },
            address: address,
            user: user
          };
        } catch (error) {
          console.error(`Error processing assignment ${assignment.id}:`, error);
          return {
            ...assignment,
            order: null,
            address: null,
            user: null
          };
        }
      })
    );

    // 5. Fetch order details for completed assignments (with order_items)
    const completedWithDetails = await Promise.all(
      completedAssignments.map(async (assignment) => {
        try {
          // Get order details with shipping_address_id
          const { data: order, error: orderError } = await supabase
            .from('orders')
            .select(`
              order_number,
              total_amount,
              created_at,
              shipping_address_id,
              user_id,
              order_items (
                id,
                product_id,
                quantity,
                unit_price,
                total_price,
                created_at,
                product_details:products (
                  product_name,
                  sku,
                  category,
                  description,
                  price,
                  product_status,
                  stock_quantity
                )
              )
            `)
            .eq('id', assignment.order_id)
            .single();

          if (orderError || !order) {
            return {
              ...assignment,
              order: null,
              address: null,
              user: null
            };
          }

          // Process order items for completed deliveries
          const processedOrderItems = (order.order_items || []).map((item: any) => {
            const productDetails = item.product_details || item.products;
            
            return {
              id: item.id,
              product_id: item.product_id,
              quantity: item.quantity,
              unit_price: item.unit_price,
              total_price: item.total_price,
              created_at: item.created_at,
              product_details: productDetails ? {
                name: productDetails.product_name,
                sku: productDetails.sku,
                category: productDetails.category,
                description: productDetails.description,
                price: productDetails.price,
                status: productDetails.product_status,
                stock: productDetails.stock_quantity
              } : null
            };
          });

          // Get address details for completed deliveries
          let address = null;
          if (order.shipping_address_id) {
            const { data: addressData, error: addressError } = await supabase
              .from('addresses')
              .select('*')
              .eq('id', order.shipping_address_id)
              .single();
            
            if (!addressError) {
              address = addressData;
            }
          }

          // Get user details for completed deliveries
          let user = null;
          if (order.user_id) {
            // First try to get from users table
            const { data: userData, error: userError } = await supabase
              .from('users')
              .select('email, phone, full_name')
              .eq('id', order.user_id)
              .single();
            
            if (!userError && userData) {
              user = userData;
            } else {
              // Fallback to auth.users
              try {
                const { data: authUser } = await supabase.auth.admin.getUserById(order.user_id);
                if (authUser && authUser.user) {
                  user = {
                    email: authUser.user.email || 'No email',
                    phone: authUser.user.user_metadata?.phone || 'No phone',
                    full_name: authUser.user.user_metadata?.full_name || 
                              authUser.user.user_metadata?.name || 
                              'Unknown Customer'
                  };
                }
              } catch (authError) {
                console.error('Error fetching auth user:', authError);
              }
            }
          }

          const totalItems = processedOrderItems.reduce((sum: number, item: any) => 
            sum + (item.quantity || 0), 0
          );

          return {
            ...assignment,
            order: {
              order_number: order.order_number,
              total_amount: order.total_amount,
              created_at: order.created_at,
              order_items: processedOrderItems,
              total_items: totalItems,
              shipping_address_id: order.shipping_address_id
            },
            address: address,
            user: user
          };
        } catch (error) {
          console.error(`Error fetching order for completed assignment ${assignment.id}:`, error);
          return {
            ...assignment,
            order: null,
            address: null,
            user: null
          };
        }
      })
    );

    // 6. Calculate statistics
    const statistics = {
      total: assignments.length,
      delivered: assignments.filter(a => a.status === 'delivered').length,
      pending: assignments.filter(a => ['assigned', 'accepted'].includes(a.status)).length,
      in_progress: assignments.filter(a => ['picked_up', 'out_for_delivery'].includes(a.status)).length
    };

    // 7. Return response
    return NextResponse.json({
      success: true,
      active_assignments: activeWithDetails.filter(item => item.order !== null),
      completed_deliveries: completedWithDetails.filter(item => item.order !== null),
      statistics
    });

  } catch (error: any) {
    // Handle JWT errors
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Handle other errors
    console.error('Assignments fetch error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch assignments' },
      { status: 500 }
    );
  }
}