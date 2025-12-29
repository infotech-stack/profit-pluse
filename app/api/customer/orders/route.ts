// app/api/user/orders/route.ts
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

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabase();
    const body = await request.json();
    const { productId, quantity, shippingAddress, paymentMethod } = body;

    // Get user from your auth context (adjust based on your auth setup)
    const authHeader = request.headers.get('authorization');
    // In a real app, you'd validate the user session here

    if (!productId || !quantity) {
      return NextResponse.json(
        { error: 'Product ID and quantity are required' },
        { status: 400 }
      );
    }

    // Get product details
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (productError || !product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Check stock availability
    if (product.stock_quantity < quantity) {
      return NextResponse.json(
        { error: 'Insufficient stock' },
        { status: 400 }
      );
    }

    // Create order
    const orderData = {
      user_id: 'user-id-from-auth', // Replace with actual user ID from auth
      total_amount: product.price * quantity,
      status: 'pending',
      shipping_address: shippingAddress,
      payment_method: paymentMethod,
      order_items: [
        {
          product_id: productId,
          quantity: quantity,
          unit_price: product.price,
          total_price: product.price * quantity
        }
      ]
    };

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert([orderData])
      .select()
      .single();

    if (orderError) {
      console.error('Order creation error:', orderError);
      return NextResponse.json(
        { error: 'Failed to create order' },
        { status: 400 }
      );
    }

    // Update product stock
    const { error: stockError } = await supabase
      .from('products')
      .update({ 
        stock_quantity: product.stock_quantity - quantity,
        updated_at: new Date().toISOString()
      })
      .eq('id', productId);

    if (stockError) {
      console.error('Stock update error:', stockError);
    }

    return NextResponse.json({ 
      success: true,
      order,
      message: 'Order placed successfully' 
    });
  } catch (error) {
    console.error('Error in POST order:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}