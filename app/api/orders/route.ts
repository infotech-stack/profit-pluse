// app/api/orders/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface ProductImage {
  image_url: string;
}

interface Product {
  product_name: string;
  product_images: ProductImage[];
}

interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  commission_value: number;
  business_value: number;
  products?: Product; // Make optional since some items might not have products
}

interface Address {
  id: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  country: string;
  postal_code?: string;
  is_default?: boolean;
}

interface Order {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  created_at: string;
  updated_at: string;
  shipping_address_id: string;
  member_id: string | null;
  order_items: OrderItem[];
  address_summary?: Partial<Address>;
}

export async function GET(request: NextRequest) {
  try {
    // Get user from auth header
    const authHeader = request.headers.get('Authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Fetch user's addresses
    const { data: addresses, error: addressError } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', user.id);

    if (addressError) {
      console.error('Error fetching addresses:', addressError);
      return NextResponse.json({ error: 'Failed to fetch addresses' }, { status: 500 });
    }

    // Fetch orders for this user
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (ordersError || !orders) {
      console.error('Error fetching orders:', ordersError);
      return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
    }

    // If no orders, return empty
    if (orders.length === 0) {
      return NextResponse.json({
        success: true,
        orders: [],
        addresses: addresses || [],
        count: 0
      });
    }

    // Fetch all order_items for these orders along with products & product_images
    const orderIds = orders.map(o => o.id);
    const { data: orderItems, error: orderItemsError } = await supabase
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

    if (orderItemsError) {
      console.error('Error fetching order items:', orderItemsError);
      // Don't fail here, just continue with empty order items
    }

    // Merge order_items into orders
    const transformedOrders: Order[] = orders.map(order => {
      const itemsForOrder = (orderItems || []).filter(item => item.order_id === order.id);
      const orderAddress = (addresses || []).find(addr => addr.id === order.shipping_address_id);

      // Handle case where order_items might not have products relation
      const formattedItems = itemsForOrder.map(item => ({
        id: item.id,
        order_id: item.order_id,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: Number(item.unit_price || 0),
        total_price: Number(item.total_price || 0),
        commission_value: Number(item.commission_value || 0),
        business_value: Number(item.business_value || 0),
        products: item.products || undefined
      }));

      return {
        ...order,
        order_items: formattedItems,
        address_summary: orderAddress
          ? {
              address_line1: orderAddress.address_line1,
              city: orderAddress.city,
              state: orderAddress.state,
              country: orderAddress.country
            }
          : undefined // Use undefined instead of null
      };
    });

    return NextResponse.json({
      success: true,
      orders: transformedOrders,
      addresses: addresses || [],
      count: transformedOrders.length
    });

  } catch (error) {
    console.error('Orders fetch error:', error);
    return NextResponse.json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}