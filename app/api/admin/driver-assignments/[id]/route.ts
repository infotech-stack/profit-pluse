//api/admin/driver-assignments/[id]/route.ts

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

// GET - Get specific assignment
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = getSupabase();
    
    // Get params from the promise
    const { id } = await context.params;
    
    // Get user from auth header
    const authHeader = request.headers.get('authorization');
    // In a real app, you'd validate the admin user here

    const { data, error } = await supabase
      .from('admin_order_assignments')
      .select('*')
      .eq('assignment_id', id)
      .single();

    if (error) {
      console.error('Error fetching assignment:', error);
      return NextResponse.json(
        { error: 'Assignment not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      success: true,
      assignment: data 
    });
  } catch (error) {
    console.error('Error in GET assignment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update assignment status
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = getSupabase();
    
    // Get params from the promise
    const { id } = await context.params;
    
    const body = await request.json();
    
    // Validation
    const { status, notes } = body;

    if (!status) {
      return NextResponse.json(
        { error: 'Status is required' },
        { status: 400 }
      );
    }

    // Valid statuses
    const validStatuses = ['assigned', 'accepted', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      );
    }

    // Get user from auth header
    const authHeader = request.headers.get('authorization');
    // In a real app, you'd validate the admin user here

    // Get current assignment
    const { data: assignment, error: fetchError } = await supabase
      .from('driver_assignments')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !assignment) {
      return NextResponse.json(
        { error: 'Assignment not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: any = {
      status: status,
      updated_at: new Date().toISOString()
    };

    // Add notes if provided
    if (notes) {
      updateData.notes = assignment.notes 
        ? `${assignment.notes}\n[${status.toUpperCase()}] ${notes}`
        : `[${status.toUpperCase()}] ${notes}`;
    }

    // Add timestamps based on status
    if (status === 'delivered') {
      updateData.actual_delivery_time = new Date().toISOString();
      updateData.delivery_time = new Date().toISOString();
    }
    
    if (status === 'picked_up') {
      updateData.pickup_time = new Date().toISOString();
    }
    
    if (status === 'accepted') {
      updateData.driver_accepted_at = new Date().toISOString();
    }

    // Update assignment
    const { error: updateError } = await supabase
      .from('driver_assignments')
      .update(updateData)
      .eq('id', id);

    if (updateError) {
      console.error('Error updating assignment:', updateError);
      return NextResponse.json(
        { error: 'Failed to update assignment' },
        { status: 400 }
      );
    }

    // Map status to tracking status
    const trackingStatusMap: Record<string, string> = {
      'assigned': 'assigned_to_driver',
      'accepted': 'driver_accepted',
      'picked_up': 'picked_up',
      'out_for_delivery': 'out_for_delivery',
      'delivered': 'delivered',
      'cancelled': 'cancelled'
    };

    const trackingStatus = trackingStatusMap[status] || status;

    // Add tracking entry
    const { error: trackingError } = await supabase
      .from('order_tracking')
      .insert({
        order_id: assignment.order_id,
        tracking_status: trackingStatus,
        notes: notes || `Status updated to ${status}`,
        updated_by_role: 'admin',
        updated_by_identifier: 'Admin' // Replace with actual admin ID from auth
      });

    if (trackingError) {
      console.error('Error adding tracking entry:', trackingError);
    }

    return NextResponse.json({ 
      success: true,
      message: 'Assignment updated successfully' 
    });
  } catch (error) {
    console.error('Error in PUT assignment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}