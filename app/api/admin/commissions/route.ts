// app/api/admin/commissions/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface Commission {
  id: string;
  commission_amount: number;
  level: number;
  status: 'pending' | 'paid' | 'cancelled';
  created_at: string;
  member_id: string;
  order_id: string;
  orders?: {
    id: string;
    order_number: string;
    total_amount: number;
    status: string;
    created_at: string;
    user_id: string;
    shipping_address_id: string;
    addresses?: {
      full_name: string;
      phone: string;
      city: string;
      state: string;
    };
    order_items?: Array<{
      id: string;
      quantity: number;
      unit_price: number;
      total_price: number;
      products?: {
        product_name: string;
        price: number;
        commission_value: number;
        business_value: number;
        product_images?: Array<{
          image_url: string;
        }>;
      };
    }>;
  };
  members?: {
    id: string;
    email: string;
    full_name?: string;
    phone?: string;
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

    // Check if user is admin
    if (user.user_metadata?.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }


    // First, get all commissions with basic order details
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
      .order('created_at', { ascending: false });

    if (commissionsError) {
      console.error('Admin commissions fetch error:', commissionsError);
      return NextResponse.json({ error: 'Failed to fetch commissions' }, { status: 500 });
    }



    // Get order IDs and member IDs
    const orderIds = commissions?.map(c => c.order_id).filter(Boolean) || [];
    const memberIds = commissions?.map(c => c.member_id).filter(Boolean) || [];
    const shippingAddressIds = commissions?.map(c => c.orders?.[0]?.shipping_address_id).filter(Boolean) || [];




    // Fetch additional data in parallel
    const [
      { data: orderItems, error: orderItemsError },
      { data: shippingAddresses, error: addressesError },
      memberDetails
    ] = await Promise.all([
      // Get order items for these orders
      orderIds.length > 0 ?
        supabase
          .from('order_items')
          .select(`
            *,
            products (
              product_name,
              price,
              commission_value,
              business_value,
              product_images (
                image_url
              )
            )
          `)
          .in('order_id', orderIds) :
        Promise.resolve({ data: [], error: null }),
      
      // Get shipping addresses
      shippingAddressIds.length > 0 ?
        supabase
          .from('addresses')
          .select('*')
          .in('id', shippingAddressIds) :
        Promise.resolve({ data: [], error: null }),
      
      // Fetch member details
      (async () => {
        const details = [];
        for (const memberId of memberIds) {
          try {
            const { data: { user }, error } = await supabase.auth.admin.getUserById(memberId);
            if (!error && user) {
              details.push({
                id: user.id,
                email: user.email,
                full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Member',
                phone: user.user_metadata?.phone || 'Not provided'
              });
            } else {
              console.log(`Member ${memberId} not found:`, error);
              // Add placeholder for missing member
              details.push({
                id: memberId,
                email: 'deleted@user.com',
                full_name: 'Deleted Member',
                phone: 'Not available'
              });
            }
          } catch (error) {
            console.error(`Error fetching member ${memberId}:`, error);
            // Add placeholder for error case
            details.push({
              id: memberId,
              email: 'error@fetching.com',
              full_name: 'Error Fetching',
              phone: 'N/A'
            });
          }
        }
        return details;
      })()
    ]);

    if (orderItemsError) {
      console.error('Order items fetch error:', orderItemsError);
    }

    if (addressesError) {
      console.error('Addresses fetch error:', addressesError);
    }

    // Create maps for quick lookup
    const addressesMap = new Map();
    shippingAddresses?.forEach(addr => {
      addressesMap.set(addr.id, addr);
    });

    const orderItemsMap = new Map();
    orderItems?.forEach(item => {
      if (!orderItemsMap.has(item.order_id)) {
        orderItemsMap.set(item.order_id, []);
      }
      orderItemsMap.get(item.order_id).push(item);
    });

    const membersMap = new Map();
    memberDetails?.forEach(member => {
      membersMap.set(member.id, member);
    });

    // Combine all data
    const commissionsWithDetails: Commission[] = commissions?.map(commission => {
      // Handle orders as array (Supabase returns relationships as arrays)
      const orderData = Array.isArray(commission.orders) ? commission.orders[0] : commission.orders;
      const member = membersMap.get(commission.member_id);
      const shippingAddressId = orderData?.shipping_address_id;
      const address = shippingAddressId ? addressesMap.get(shippingAddressId) : undefined;
      const relatedOrderItems = orderData?.id ? orderItemsMap.get(orderData.id) || [] : [];

      return {
        ...commission,
        orders: orderData ? {
          ...orderData,
          addresses: address ? {
            full_name: address.full_name || 'N/A',
            phone: address.phone || 'N/A',
            city: address.city || 'N/A',
            state: address.state || 'N/A'
          } : undefined,
          order_items: relatedOrderItems
        } : undefined,
        members: member || undefined
      };
    }) || [];

  

    // Calculate summary statistics
    const totalCommission = commissionsWithDetails.reduce((sum, commission) => sum + commission.commission_amount, 0);
    const pendingCommission = commissionsWithDetails
      .filter(c => c.status === 'pending')
      .reduce((sum, commission) => sum + commission.commission_amount, 0);
    const paidCommission = commissionsWithDetails
      .filter(c => c.status === 'paid')
      .reduce((sum, commission) => sum + commission.commission_amount, 0);
    const cancelledCommission = commissionsWithDetails
      .filter(c => c.status === 'cancelled')
      .reduce((sum, commission) => sum + commission.commission_amount, 0);

    // Get statistics
    const uniqueMemberIds = [...new Set(commissionsWithDetails.map(c => c.member_id).filter(Boolean))];
    const totalMembers = uniqueMemberIds.length;
    const totalOrders = new Set(commissionsWithDetails.map(c => c.order_id).filter(Boolean)).size;

    return NextResponse.json({
      success: true,
      commissions: commissionsWithDetails,
      summary: {
        totalCommission: parseFloat(totalCommission.toFixed(2)),
        pendingCommission: parseFloat(pendingCommission.toFixed(2)),
        paidCommission: parseFloat(paidCommission.toFixed(2)),
        cancelledCommission: parseFloat(cancelledCommission.toFixed(2)),
        totalMembers,
        totalOrders,
        totalCommissions: commissionsWithDetails.length
      }
    });

  } catch (error) {
    console.error('Admin commissions API error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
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

    // Check if user is admin
    if (user.user_metadata?.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { commissionId, status } = await request.json();

    if (!commissionId || !status) {
      return NextResponse.json({ error: 'Commission ID and status are required' }, { status: 400 });
    }

    // Validate status
    const validStatuses = ['pending', 'paid', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
    }


    // Update commission status
    const { data: commission, error: updateError } = await supabase
      .from('order_commissions')
      .update({ 
        status,
        updated_at: new Date().toISOString()
      })
      .eq('id', commissionId)
      .select()
      .single();

    if (updateError) {
      console.error('Commission update error:', updateError);
      return NextResponse.json({ error: 'Failed to update commission' }, { status: 500 });
    }



    return NextResponse.json({
      success: true,
      commission,
      message: `Commission status updated to ${status}`
    });

  } catch (error) {
    console.error('Commission update API error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}