// app/api/member/commissions/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface Commission {
  id: string;
  commission_amount: number;
  status: string;
  level: number;
  created_at: string;
  order_id: string | null;
  orders: {
    id: string;
    order_number: string;
    total_amount: number;
    status: string;
    created_at: string;
    user_id: string;
    shipping_address_id: string;
  } | null;
  order_items: Array<{
    id: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    products: {
      product_name: string;
      product_images: Array<{ image_url: string }>;
    } | null;
  }>;
  customer?: {
    id: string;
    email: string;
    full_name: string;
    phone: string;
    avatar_url?: string;
  };
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    if (user.user_metadata?.role !== 'member') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Get commissions with order details using a simpler approach
    const { data: commissions, error: commissionsError } = await supabase
      .from('order_commissions')
      .select(`
        *,
        orders (
          id,
          order_number,
          total_amount,
          status,
          created_at,
          user_id,
          shipping_address_id
        )
      `)
      .eq('member_id', user.id)
      .order('created_at', { ascending: false });

    if (commissionsError) {
      console.error('Commission fetch error:', commissionsError);
      return NextResponse.json({ error: 'Failed to fetch commissions' }, { status: 500 });
    }

    // Filter out commissions with valid order_id for further queries
    const validCommissions = commissions?.filter(c => c.order_id) || [];
    const orderIds = validCommissions.map(c => c.order_id);
    const userIds = [...new Set(validCommissions
      .map(c => {
        // Handle array response from Supabase
        const orderData = Array.isArray(c.orders) ? c.orders[0] : c.orders;
        return orderData?.user_id;
      })
      .filter(Boolean)
    )];

    // Fetch order items for all valid orders
    let orderItems: any[] = [];
    if (orderIds.length > 0) {
      const { data: itemsData, error: itemsError } = await supabase
        .from('order_items')
        .select(`
          *,
          products (
            product_name,
            product_images (
              image_url
            )
          )
        `)
        .in('order_id', orderIds);

      if (!itemsError) {
        orderItems = itemsData || [];
      }
    }

    // Fetch customers from auth.users using admin API
    const customers = new Map<string, any>();
    
    // First, try to get users from public.user_profiles if you have such table
    // Otherwise, use auth.admin.getUserById for each user
    if (userIds.length > 0) {
      // If you have a user_profiles table, use this:
      const { data: profilesData } = await supabase
        .from('user_profiles')
        .select('*')
        .in('id', userIds);

      if (profilesData) {
        profilesData.forEach(profile => {
          customers.set(profile.id, {
            id: profile.id,
            email: profile.email || '',
            full_name: profile.full_name || profile.name || 'Customer',
            phone: profile.phone || 'Not provided',
            avatar_url: profile.avatar_url
          });
        });
      } else {
        // Fallback to auth API for remaining users
        for (const userId of userIds) {
          if (!customers.has(userId)) {
            try {
              const { data: userData } = await supabase.auth.admin.getUserById(userId);
              if (userData?.user) {
                const authUser = userData.user;
                customers.set(authUser.id, {
                  id: authUser.id,
                  email: authUser.email || '',
                  full_name: authUser.user_metadata?.full_name || 
                            authUser.user_metadata?.name || 
                            authUser.email?.split('@')[0] || 
                            'Customer',
                  phone: authUser.user_metadata?.phone || 'Not provided',
                  avatar_url: authUser.user_metadata?.avatar_url
                });
              }
            } catch (err) {
              console.error(`Error fetching user ${userId}:`, err);
            }
          }
        }
      }
    }

    // Combine all data
    const commissionsWithDetails: Commission[] = (commissions || []).map((commission: any) => {
      const orderId = commission.order_id;
      
      // Handle orders data structure
      let orderData = null;
      if (commission.orders) {
        orderData = Array.isArray(commission.orders) ? commission.orders[0] : commission.orders;
      }
      
      const customerId = orderData?.user_id;
      const relatedOrderItems = orderId ? orderItems.filter(item => item.order_id === orderId) : [];
      
      // Get customer data if available
      let customer = undefined;
      if (customerId) {
        customer = customers.get(customerId);
      }

      return {
        id: commission.id,
        commission_amount: Number(commission.commission_amount),
        status: commission.status,
        level: commission.level,
        created_at: commission.created_at,
        order_id: orderId,
        orders: orderData ? {
          id: orderData.id,
          order_number: orderData.order_number,
          total_amount: Number(orderData.total_amount),
          status: orderData.status,
          created_at: orderData.created_at,
          user_id: orderData.user_id,
          shipping_address_id: orderData.shipping_address_id
        } : null,
        order_items: relatedOrderItems.map((item: any) => ({
          id: item.id,
          order_id: item.order_id,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
          total_price: Number(item.total_price),
          products: item.products ? {
            product_name: item.products.product_name,
            product_images: Array.isArray(item.products.product_images) 
              ? item.products.product_images 
              : []
          } : null
        })),
        customer: customer ? {
          id: customer.id,
          email: customer.email,
          full_name: customer.full_name,
          phone: customer.phone,
          ...(customer.avatar_url && { avatar_url: customer.avatar_url })
        } : undefined
      };
    });

    // Calculate summary statistics
    const totalCommission = commissionsWithDetails.reduce((sum, c) => sum + c.commission_amount, 0);
    const pendingCommission = commissionsWithDetails
      .filter(c => c.status === 'pending')
      .reduce((sum, c) => sum + c.commission_amount, 0);
    const paidCommission = commissionsWithDetails
      .filter(c => c.status === 'paid')
      .reduce((sum, c) => sum + c.commission_amount, 0);

    // Get unique customer count from commissions with customer data
    const uniqueCustomerIds = new Set(
      commissionsWithDetails
        .filter(c => c.customer)
        .map(c => c.customer!.id)
    );

    return NextResponse.json({
      success: true,
      commissions: commissionsWithDetails,
      summary: {
        totalCommission: parseFloat(totalCommission.toFixed(2)),
        pendingCommission: parseFloat(pendingCommission.toFixed(2)),
        paidCommission: parseFloat(paidCommission.toFixed(2)),
        totalOrders: commissionsWithDetails.length,
        totalCustomers: uniqueCustomerIds.size
      }
    });

  } catch (error) {
    console.error('Commissions API error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}