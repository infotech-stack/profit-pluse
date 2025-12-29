// app/api/member/dashboard/route.ts - SIMPLIFIED VERSION
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: Request) {
  try {
    // Extract token
    const token = req.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Get member from token
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userData.user) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });

    const memberId = userData.user.id;

    // Parallel fetch for better performance
    const [
      walletRes,
      ordersRes,
      commissionsRes,
      incomeRes,
      networkRes
    ] = await Promise.all([
      supabaseAdmin.from('member_wallets').select('*').eq('member_id', memberId).single(),
      supabaseAdmin.from('orders').select('id, order_number, total_amount, status, created_at')
        .eq('member_id', memberId).order('created_at', { ascending: false }).limit(3),
      supabaseAdmin.from('order_commissions').select('id, commission_amount, status, created_at')
        .eq('member_id', memberId).order('created_at', { ascending: false }).limit(3),
      supabaseAdmin.from('income_ledger').select('id, income_type, amount, period_start, period_end, created_at')
        .eq('member_id', memberId).order('created_at', { ascending: false }).limit(3),
      supabaseAdmin.from('user_tree').select('id, user_id, parent_id, position, created_at')
        .eq('parent_id', memberId).order('created_at', { ascending: true })
    ]);

    // Process network with BV/CV
    let enhancedNetwork = [];
    if (networkRes.data && networkRes.data.length > 0) {
      for (const member of networkRes.data) {
        try {
          // Get user full_name from auth
          const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(member.user_id);
          const fullName = authUser?.user?.user_metadata?.full_name || '';

          // Get user email
          const email = authUser?.user?.email || '';

          // Calculate BV/CV
          let bv = 0, cv = 0;
          
          // Get orders for this network member
          const { data: memberOrders } = await supabaseAdmin
            .from('orders')
            .select('id')
            .eq('member_id', member.user_id);

          if (memberOrders && memberOrders.length > 0) {
            const orderIds = memberOrders.map(o => o.id);
            
            // Get order items for these orders
            const { data: orderItems } = await supabaseAdmin
              .from('order_items')
              .select('business_value, commission_value')
              .in('order_id', orderIds);

            if (orderItems) {
              bv = orderItems.reduce((sum, item) => sum + (Number(item.business_value) || 0), 0);
              cv = orderItems.reduce((sum, item) => sum + (Number(item.commission_value) || 0), 0);
            }
          }

          enhancedNetwork.push({
            ...member,
            full_name: fullName,
            email: email,
            bv: bv,
            cv: cv
          });
        } catch (error) {
          console.error(`Error processing member ${member.user_id}:`, error);
          enhancedNetwork.push({
            ...member,
            full_name: '',
            email: '',
            bv: 0,
            cv: 0
          });
        }
      }
    }

    // Combine all data
    const dashboardData = {
      wallet: walletRes.data || {},
      orders: ordersRes.data || [],
      commissions: commissionsRes.data || [],
      income: incomeRes.data || [],
      network: enhancedNetwork,
    };

    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error('Dashboard API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}