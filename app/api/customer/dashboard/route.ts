// File: app/api/customer/dashboard/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(req: NextRequest) {
  try {
    // Get user id from query
    const userId = req.nextUrl.searchParams.get('user_id');
    if (!userId) {
      return NextResponse.json({ error: 'user_id is required' }, { status: 400 });
    }

    // --- 1. Recent Orders (last 3 orders with items)
    const { data: recentOrdersData, error: ordersError } = await supabase
      .from('orders')
      .select(`
        id,
        order_number,
        total_amount,
        status,
        created_at,
        order_items (
          product_id,
          quantity,
          unit_price,
          total_price
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(3);

    if (ordersError) throw ordersError;

    // --- 2. Recommended Products (any 3 products with primary image)
    const { data: recommendedProducts, error: productsError } = await supabase
      .from('products')
      .select(`
        *,
        product_images!inner (
          image_url,
          is_primary
        )
      `)
      .order('created_at', { ascending: false })
      .limit(3);

    if (productsError) throw productsError;

    // Map products to include only primary image
    const productsWithImage = recommendedProducts.map((p: any) => {
      const primaryImage = p.product_images.find((img: any) => img.is_primary) || null;
      return {
        ...p,
        image_url: primaryImage?.image_url || null,
      };
    });

    // --- 3. Stats
    const { data: statsData, error: statsError } = await supabase
      .from('orders')
      .select('status')
      .eq('user_id', userId);

    if (statsError) throw statsError;

    const totalOrders = statsData.length;
    const delivered = statsData.filter((o) => o.status === 'delivered').length;
    const ongoing = statsData.filter((o) =>
      ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)
    ).length;
    const pendingPayments = statsData.filter((o) => o.status === 'pending').length;

    const dashboard = {
      recentOrders: recentOrdersData || [],
      recommendedProducts: productsWithImage || [],
      stats: {
        totalOrders,
        delivered,
        ongoing,
        pendingPayments,
      },
    };

    return NextResponse.json(dashboard);
  } catch (err) {
    console.error('Dashboard fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch dashboard' }, { status: 500 });
  }
}
