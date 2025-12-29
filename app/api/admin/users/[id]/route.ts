//app/api/admin/users/[id]/route.ts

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
    
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      console.error('Auth error:', userError);
      return { error: 'Invalid token', status: 401 };
    }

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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> } // Change params to Promise
) {
  try {
    // Await the params to get the actual values
    const resolvedParams = await params;
    const userId = resolvedParams.id;

    const authResult = await verifyAdminAccess(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { supabase } = authResult;

    // Get user from auth.users
    const { data: authUser, error: authUserError } = await supabase.auth.admin.getUserById(userId);

    if (authUserError || !authUser.user) {
      console.error('Error fetching auth user:', authUserError);
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const user = authUser.user;
    const userType = user.user_metadata?.role || 'customer';
    let userData: any = {
      id: user.id,
      email: user.email,
      phone: user.phone || user.user_metadata?.phone || '',
      full_name: user.user_metadata?.full_name || user.user_metadata?.name || '',
      role: userType,
      created_at: user.created_at,
      last_sign_in_at: user.last_sign_in_at,
      email_confirmed_at: user.email_confirmed_at,
      user_metadata: user.user_metadata,
      statistics: {}
    };

  

    // Get driver data if user is a driver
    if (userType === 'driver') {
      const { data: driverData } = await supabase
        .from('drivers')
        .select('*')
        .eq('id', userId)
        .single();

      userData.driver_data = driverData;
    }

    // Get user orders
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
          product_details:products (
            product_name,
            sku,
            category,
            price
          )
        ),
        shipping_address:addresses (
          address_line1,
          address_line2,
          city,
          state,
          postal_code,
          country
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (!ordersError) {
      userData.orders = orders || [];
      userData.statistics.total_orders = orders?.length || 0;

      if (userType === 'customer') {
        const totalSpent = orders?.reduce((sum: number, order: any) => {
          return sum + (parseFloat(order.total_amount) || 0);
        }, 0) || 0;

        userData.statistics.total_spent = totalSpent;
        userData.statistics.average_order_value = orders?.length ? totalSpent / orders.length : 0;
        userData.statistics.last_order_date = orders?.[0]?.created_at || null;
      }
    }

    // Get commissions for members
    if (userType === 'member') {
      const { data: commissions } = await supabase
        .from('order_commissions')
        .select(`
          *,
          order:order_id (
            id,
            total_amount,
            created_at
          )
        `)
        .eq('member_id', userId)
        .order('created_at', { ascending: false });

      userData.commissions = commissions || [];
      
      const totalCommission = commissions?.reduce((sum: number, c: any) => 
        sum + parseFloat(c.commission_amount), 0) || 0;
      const pendingCommission = commissions?.filter((c: any) => c.status === 'pending')
        .reduce((sum: number, c: any) => sum + parseFloat(c.commission_amount), 0) || 0;
      const paidCommission = commissions?.filter((c: any) => c.status === 'paid')
        .reduce((sum: number, c: any) => sum + parseFloat(c.commission_amount), 0) || 0;

      userData.statistics = {
        ...userData.statistics,
        total_commission: totalCommission,
        pending_commission: pendingCommission,
        paid_commission: paidCommission,
        total_commissions: commissions?.length || 0
      };

      // Get referrals
      const { data: referrals } = await supabase
        .from('auth.users')
        .select('id, email, created_at, user_metadata')
        .eq('raw_user_meta_data->>referred_by', userId);

      userData.referrals = referrals || [];
      userData.statistics.total_referrals = referrals?.length || 0;
    }

    // Get driver assignments for drivers
    if (userType === 'driver') {
      const { data: assignments } = await supabase
        .from('driver_assignments')
        .select(`
          *,
          order:order_id (
            id,
            total_amount,
            created_at,
            user:user_id (
              email,
              user_metadata
            )
          )
        `)
        .eq('driver_id', userId)
        .order('created_at', { ascending: false });

      userData.assignments = assignments || [];
      
      const completedDeliveries = assignments?.filter((a: any) => a.status === 'delivered').length || 0;
      const pendingDeliveries = assignments?.filter((a: any) => 
        ['assigned', 'accepted', 'picked_up', 'out_for_delivery'].includes(a.status)
      ).length || 0;

      userData.statistics = {
        ...userData.statistics,
        total_assignments: assignments?.length || 0,
        completed_deliveries: completedDeliveries,
        pending_deliveries: pendingDeliveries,
        success_rate: assignments?.length ? 
          (completedDeliveries / assignments.length) * 100 : 0
      };
    }

    // Get user addresses
    const { data: addresses } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    userData.addresses = addresses || [];

    // Recent activity
    userData.recent_activity = {
      last_login: user.last_sign_in_at,
      last_order: orders?.[0]?.created_at,
      last_commission: userData.commissions?.[0]?.created_at,
      last_assignment: userData.assignments?.[0]?.created_at
    };

    return NextResponse.json({
      success: true,
      user: userData
    });

  } catch (error) {
    console.error('Error in GET user detail:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}