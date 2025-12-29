// app/api/admin/orders/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const getSupabase = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables');
  }

  return createClient(supabaseUrl, supabaseServiceKey);
};

// Helper function to verify admin access
async function verifyAdminAccess(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader) {
      return { error: 'Unauthorized', status: 401 };
    }

    const token = authHeader.replace('Bearer ', '');
    const supabase = getSupabase();
    
    // Verify the token and get user
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      console.error('Auth error:', userError);
      return { error: 'Invalid token', status: 401 };
    }

    // Check if user has admin role in user_metadata
    const userMetadata = user.user_metadata;
    if (!userMetadata?.role || userMetadata.role !== 'admin') {
      return { error: 'Insufficient permissions. Admin access required.', status: 403 };
    }

    return { user, supabase };
  } catch (error) {
    console.error('Auth verification error:', error);
    return { error: 'Internal server error', status: 500 };
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verify admin access
    const authResult = await verifyAdminAccess(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { supabase } = authResult;
    
    // Fetch orders with order items AND driver details
    const { data: orders, error: ordersError } = await supabase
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
        ),
        driver_assignments (
          id,
          status,
          assigned_at,
          pickup_time,
          actual_delivery_time,
          driver_details:drivers (
            id,
            name,
            phone,
            vehicle_type,
            vehicle_number,
            profile_image
          )
        )
      `)
      .order('created_at', { ascending: false });

    if (ordersError) {
      console.error('Error fetching orders:', ordersError);
      return NextResponse.json(
        { error: 'Failed to fetch orders' },
        { status: 400 }
      );
    }

    // Process orders with addresses, user info, and driver info
    const ordersWithDetails = await Promise.all(
      (orders || []).map(async (order) => {
        let shippingAddress = null;
        
        // 1. Process User Info
        let userInfo = {
          full_name: 'Unknown Customer',
          email: 'No email',
          phone: 'No phone',
          role: 'customer'
        };

        // 2. Process Driver Info
        let driverInfo = null;
        // We take the latest assignment if multiple exist (e.g., if one was rejected previously)
        // Sorting by assigned_at desc to get the most recent one
        const assignments = order.driver_assignments || [];
        if (assignments.length > 0) {
          // Sort in JS to ensure we get the latest assignment
          const latestAssignment = assignments.sort((a: any, b: any) => 
            new Date(b.assigned_at).getTime() - new Date(a.assigned_at).getTime()
          )[0];

          if (latestAssignment && latestAssignment.driver_details) {
            driverInfo = {
              driver_id: latestAssignment.driver_details.id,
              name: latestAssignment.driver_details.name,
              phone: latestAssignment.driver_details.phone,
              vehicle_type: latestAssignment.driver_details.vehicle_type,
              vehicle_number: latestAssignment.driver_details.vehicle_number,
              status: latestAssignment.status, // e.g., 'assigned', 'out_for_delivery', 'delivered'
              assigned_at: latestAssignment.assigned_at,
              picked_up_at: latestAssignment.pickup_time,
              delivered_at: latestAssignment.actual_delivery_time
            };
          }
        }

        try {
          // 3. Fetch Shipping Address
          if (order.shipping_address_id) {
            const { data: addressData, error: addressError } = await supabase
              .from('addresses')
              .select('address_line1, address_line2, city, state, postal_code, country')
              .eq('id', order.shipping_address_id)
              .single();

            if (!addressError && addressData) {
              shippingAddress = {
                full_address: `${addressData.address_line1}${
                  addressData.address_line2 ? ', ' + addressData.address_line2 : ''
                }, ${addressData.city}, ${addressData.state} - ${addressData.postal_code}, ${
                  addressData.country || 'India'
                }`
              };
            }
          }

          // 4. Fetch User Details from Auth
          if (order.user_id) {
            const { data: authUser } = await supabase.auth.admin.getUserById(order.user_id);
            if (authUser && authUser.user) {
              userInfo.email = authUser.user.email || 'No email';
              userInfo.full_name = authUser.user.user_metadata?.full_name || 
                                 authUser.user.user_metadata?.name || 
                                 'Unknown Customer';
              userInfo.phone = authUser.user.user_metadata?.phone || 'No phone';
              userInfo.role = authUser.user.user_metadata?.role || 'customer';
            }
          }
        } catch (error) {
          console.error('Error fetching additional data:', error);
        }

        // 5. Structure Final Object
        const orderDetails = {
          ...order,
          user_info: userInfo,
          shipping_address: shippingAddress,
          driver_info: driverInfo, // Added driver info here
          total_items: order.order_items?.reduce((sum: any, item: { quantity: any; }) => sum + item.quantity, 0) || 0,
          order_items: order.order_items?.map((item: any) => {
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
          }) || []
        };

        // Remove raw join data to keep response clean
        delete orderDetails.driver_assignments; 

        if (orderDetails.order_items) {
          orderDetails.order_items = orderDetails.order_items.map((item: any) => {
            const { products, ...rest } = item;
            return rest;
          });
        }

        return orderDetails;
      })
    );

    return NextResponse.json({ 
      success: true,
      orders: ordersWithDetails,
      count: ordersWithDetails.length
    });
  } catch (error) {
    console.error('Error in GET orders:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authResult = await verifyAdminAccess(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { supabase } = authResult;
    const body = await request.json();
    const { orderId, status } = body;

    if (!orderId || !status) {
      return NextResponse.json(
        { error: 'Order ID and status are required' },
        { status: 400 }
      );
    }

    // Update order status
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .update({ 
        status: status,
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId)
      .select()
      .single();

    if (orderError) {
      console.error('Order update error:', orderError);
      return NextResponse.json(
        { error: 'Failed to update order' },
        { status: 400 }
      );
    }

    // Fetch shipping address
    let shippingAddress = null;
    if (order.shipping_address_id) {
      const { data: addressData } = await supabase
        .from('addresses')
        .select('address_line1, address_line2, city, state, postal_code, country')
        .eq('id', order.shipping_address_id)
        .single();

      if (addressData) {
        shippingAddress = {
          full_address: `${addressData.address_line1}${
            addressData.address_line2 ? ', ' + addressData.address_line2 : ''
          }, ${addressData.city}, ${addressData.state} - ${addressData.postal_code}, ${
            addressData.country || 'India'
          }`
        };
      }
    }

    const updatedOrder = {
      ...order,
      shipping_address: shippingAddress
    };

    return NextResponse.json({ 
      success: true,
      order: updatedOrder,
      message: 'Order updated successfully' 
    });
  } catch (error) {
    console.error('Error in PUT order:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authResult = await verifyAdminAccess(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { supabase, user } = authResult;
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');

    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    console.log(`Admin ${user.id} attempted to cancel order ${orderId}`);

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .update({ 
        status: 'cancelled',
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId)
      .select()
      .single();

    if (orderError) {
      console.error('Order cancellation error:', orderError);
      return NextResponse.json(
        { error: 'Failed to cancel order' },
        { status: 400 }
      );
    }

    let shippingAddress = null;
    if (order.shipping_address_id) {
      const { data: addressData } = await supabase
        .from('addresses')
        .select('address_line1, address_line2, city, state, postal_code, country')
        .eq('id', order.shipping_address_id)
        .single();

      if (addressData) {
        shippingAddress = {
          full_address: `${addressData.address_line1}${
            addressData.address_line2 ? ', ' + addressData.address_line2 : ''
          }, ${addressData.city}, ${addressData.state} - ${addressData.postal_code}, ${
            addressData.country || 'India'
          }`
        };
      }
    }

    const updatedOrder = {
      ...order,
      shipping_address: shippingAddress
    };

    return NextResponse.json({ 
      success: true,
      order: updatedOrder,
      message: 'Order cancelled successfully' 
    });
  } catch (error) {
    console.error('Error in DELETE order:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}