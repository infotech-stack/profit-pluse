// app/api/user/address/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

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

    // Get user's addresses
    const { data: addresses, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching addresses:', error);
      return NextResponse.json({ error: 'Failed to fetch addresses' }, { status: 500 });
    }

   // In app/api/user/address/route.ts - GET method
// Already returning addresses array, but let's make sure it's clear:

return NextResponse.json({
  success: true,
  address: addresses.length > 0 ? addresses[0] : null, // Default/first address
  addresses: addresses, // All addresses for this user
  count: addresses.length,
});

  } catch (error) {
    console.error('Address fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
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

    const addressData = await request.json();

    // Check if user already has addresses
    const { data: existingAddresses } = await supabase
      .from('addresses')
      .select('id')
      .eq('user_id', user.id);

    // If this is the first address, set it as default
    const isDefault = existingAddresses?.length === 0;

    const { data: address, error } = await supabase
      .from('addresses')
      .insert({
        user_id: user.id,
        ...addressData,
        is_default: isDefault,
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving address:', error);
      return NextResponse.json({ error: 'Failed to save address' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      address: address,
      message: 'Address saved successfully',
    });

  } catch (error) {
    console.error('Address save error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// In app/api/user/address/route.ts
// Update the PUT method to handle updates properly:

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

    const addressData = await request.json();
    const { id, ...updateData } = addressData;

    // Check if this address belongs to the user
    const { data: existingAddress } = await supabase
      .from('addresses')
      .select('id, user_id')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (!existingAddress) {
      return NextResponse.json({ error: 'Address not found or unauthorized' }, { status: 404 });
    }

    // Perform the update
    const { data: address, error } = await supabase
      .from('addresses')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) {
      console.error('Error updating address:', error);
      return NextResponse.json({ error: 'Failed to update address' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      address: address,
      message: 'Address updated successfully',
    });

  } catch (error) {
    console.error('Address update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}