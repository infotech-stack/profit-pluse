// app/api/orders/create/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface AddressData {
  id?: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
}

interface PaymentData {
  amount: number;
  method: 'cod' | 'online';
  status: 'pending' | 'paid' | 'failed';
}

interface OrderCreationRequest {
  productId: string;
  quantity: number;
  address: AddressData;
  memberId?: string;
  payment: PaymentData;
}

export async function POST(request: NextRequest) {
  try {
    const body: OrderCreationRequest = await request.json();
    const { productId, quantity, address, memberId, payment } = body;

    // Validate input
    if (!productId || !quantity || !address || !payment) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get user from auth
    const authHeader = request.headers.get('Authorization');
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      console.error('Auth error:', userError);
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const paymentMethodMap: Record<string, string> = {
      cod: 'cash_on_delivery',
      online: 'online_payment'
    };

    const dbPaymentMethod = paymentMethodMap[payment.method];

    if (!dbPaymentMethod) {
      return NextResponse.json(
        { error: 'Invalid payment method' },
        { status: 400 }
      );
    }

    // Call the CORRECT database function (create_order_with_payment, not create_order_transaction)
    const { data, error } = await supabase.rpc('create_order_with_payment', {
      p_product_id: productId,
      p_quantity: quantity,
      p_user_id: user.id,
      p_member_id: memberId || null,
      p_address_data: address,
      p_payment_amount: payment.amount,
      p_payment_method: dbPaymentMethod,
      p_payment_status: payment.status,
      p_payment_date: payment.status === 'paid' ? new Date().toISOString() : null
    });

    console.log('Database function result:', { data, error });

    if (error) {
      console.error('Transaction error:', error);
      return NextResponse.json(
        { error: 'Order creation failed', details: error.message },
        { status: 500 }
      );
    }

    const result = data as any;

    if (result && result.error) {
      return NextResponse.json(
        { error: result.error, detail: result.detail },
        { status: 400 }
      );
    }

    if (!result || !result.success) {
      return NextResponse.json(
        { error: 'Order creation failed', details: result },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      order: result.order,
      message: 'Order created successfully'
    });

  } catch (error) {
    console.error('Order creation error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}