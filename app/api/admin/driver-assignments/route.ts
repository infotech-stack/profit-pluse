//api/admin/driver-assignments/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Get Supabase client with service role key
const getSupabase = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables');
  }

  return createClient(supabaseUrl, supabaseServiceKey);
};

// POST - Assign driver to order or update delivery method
// POST - Assign driver to order or update delivery method
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabase();
    const body = await request.json();
    
    // Validation
    const { order_id, driver_id, assigned_by, notes, delivery_method } = body;

    if (!order_id) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    if (!driver_id) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }

    // Get user from auth header
    const authHeader = request.headers.get('authorization');

    // First, check if order exists
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', order_id)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Check if driver is active
    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .select('*')
      .eq('id', driver_id)
      .eq('active_status', 'active')
      .single();

    if (driverError || !driver) {
      return NextResponse.json(
        { error: 'Driver is not active or does not exist' },
        { status: 400 }
      );
    }

    // Check if order already has active assignment
    const { data: existingAssignment, error: assignmentError } = await supabase
      .from('driver_assignments')
      .select('*')
      .eq('order_id', order_id)
      .not('status', 'in', '("rejected","cancelled","failed","delivered")')
      .maybeSingle();

    if (existingAssignment) {
      return NextResponse.json(
        { error: 'Order already has an active driver assignment' },
        { status: 400 }
      );
    }

    // Validate order status
    const validOrderStatuses = ['confirmed', 'processing', 'pending'];
    if (!validOrderStatuses.includes(order.status)) {
      return NextResponse.json(
        { error: `Order must be in confirmed, processing, or pending status. Current status: ${order.status}` },
        { status: 400 }
      );
    }

    let result;
    let assignmentId = null;
    
    // Determine the delivery method to use
    const finalDeliveryMethod = delivery_method || order.delivery_method || 'own_driver';
    
    // Validate delivery method
    const validDeliveryMethods = ['courier', 'own_driver', 'pickup'];
    if (!validDeliveryMethods.includes(finalDeliveryMethod)) {
      return NextResponse.json(
        { error: `Invalid delivery method: ${finalDeliveryMethod}. Must be: courier, own_driver, or pickup` },
        { status: 400 }
      );
    }

    // If setting to own_driver, we need to assign a driver
    if (finalDeliveryMethod === 'own_driver') {
      // Create new assignment
      const { data: assignment, error: assignError } = await supabase
        .from('driver_assignments')
        .insert({
          order_id: order_id,
          driver_id: driver_id,
          assigned_by: assigned_by || 'Admin',
          status: 'assigned',
          notes: notes
        })
        .select('id')
        .single();

      if (assignError) {
        console.error('Error creating assignment:', assignError);
        return NextResponse.json(
          { error: 'Failed to assign driver' },
          { status: 400 }
        );
      }

      assignmentId = assignment.id;
    }

    // Update order with delivery method and status
    const newStatus = finalDeliveryMethod === 'own_driver' ? 'processing' : 
                     finalDeliveryMethod === 'courier' ? 'confirmed' : 
                     order.status;

    const { error: updateError } = await supabase
      .from('orders')
      .update({
        status: newStatus,
        delivery_method: finalDeliveryMethod,
        updated_at: new Date().toISOString()
      })
      .eq('id', order_id);

    if (updateError) {
      console.error('Error updating order:', updateError);
      return NextResponse.json(
        { error: 'Failed to update order' },
        { status: 400 }
      );
    }

    // Add tracking entry
    const trackingNotes = finalDeliveryMethod === 'own_driver' 
      ? `Driver assigned for delivery. Driver ID: ${driver_id}` + (notes ? ` - ${notes}` : '')
      : finalDeliveryMethod === 'courier' 
        ? 'Assigned to courier partner' + (notes ? ` - ${notes}` : '')
        : finalDeliveryMethod === 'pickup' 
          ? 'Order marked for customer pickup' + (notes ? ` - ${notes}` : '')
          : 'Delivery method updated';

    const trackingStatus = finalDeliveryMethod === 'own_driver' ? 'assigned_to_driver'
                         : finalDeliveryMethod === 'courier' ? 'assigned_to_courier'
                         : finalDeliveryMethod === 'pickup' ? 'ready_for_pickup'
                         : 'status_updated';

    const { error: trackingError } = await supabase
      .from('order_tracking')
      .insert({
        order_id: order_id,
        tracking_status: trackingStatus,
        notes: trackingNotes,
        updated_by_role: 'admin',
        updated_by_identifier: assigned_by || 'Admin'
      });

    if (trackingError) {
      console.error('Error adding tracking entry:', trackingError);
      // Don't fail the request if tracking fails
    }

    result = {
      success: true,
      assignment_id: assignmentId,
      delivery_method_set: finalDeliveryMethod,
      order_updated: true,
      message: `Driver assigned successfully. Delivery method set to ${finalDeliveryMethod}`
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error in POST driver-assignments:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET - Fetch assignments (unchanged from your original)
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabase();
    const { searchParams } = new URL(request.url);
    
    const order_id = searchParams.get('order_id');
    const driver_id = searchParams.get('driver_id');
    const status = searchParams.get('status');

    let query = supabase
      .from('driver_assignments')
      .select(`
        *,
        drivers (*),
        orders (*)
      `);

    // Apply filters
    if (order_id) {
      query = query.eq('order_id', order_id);
    }
    
    if (driver_id) {
      query = query.eq('driver_id', driver_id);
    }
    
    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching assignments:', error);
      return NextResponse.json(
        { error: 'Failed to fetch assignments' },
        { status: 400 }
      );
    }

    return NextResponse.json({ 
      success: true,
      assignments: data || [] 
    });
  } catch (error) {
    console.error('Error in GET driver-assignments:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Cancel assignment (updated to use driver_assignments table)
export async function DELETE(request: NextRequest) {
  try {
    const supabase = getSupabase();
    const { searchParams } = new URL(request.url);
    
    const assignment_id = searchParams.get('id');

    if (!assignment_id) {
      return NextResponse.json(
        { error: 'Assignment ID is required' },
        { status: 400 }
      );
    }

    // Get assignment details first
    const { data: assignment, error: fetchError } = await supabase
      .from('driver_assignments')
      .select('*')
      .eq('id', assignment_id)
      .single();

    if (fetchError || !assignment) {
      return NextResponse.json(
        { error: 'Assignment not found' },
        { status: 404 }
      );
    }

    // Update assignment status to cancelled
    const { error: updateError } = await supabase
      .from('driver_assignments')
      .update({
        status: 'cancelled',
        notes: assignment.notes 
          ? `${assignment.notes}\n[Cancelled by Admin]`
          : 'Cancelled by Admin',
        updated_at: new Date().toISOString()
      })
      .eq('id', assignment_id);

    if (updateError) {
      console.error('Error cancelling assignment:', updateError);
      return NextResponse.json(
        { error: 'Failed to cancel assignment' },
        { status: 400 }
      );
    }

    // Add tracking entry
    const { error: trackingError } = await supabase
      .from('order_tracking')
      .insert({
        order_id: assignment.order_id,
        tracking_status: 'cancelled',
        notes: 'Driver assignment cancelled by admin',
        updated_by_role: 'admin',
        updated_by_identifier: 'Admin'
      });

    if (trackingError) {
      console.error('Error adding tracking entry:', trackingError);
    }

    return NextResponse.json({ 
      success: true,
      message: 'Assignment cancelled successfully' 
    });
  } catch (error) {
    console.error('Error in DELETE driver-assignments:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}