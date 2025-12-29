// app/api/driver/assignments/[id]/status/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
const JWT_SECRET = process.env.DRIVER_JWT_SECRET!;

// Helper to verify token
const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch (error) {
    return null;
  }
};

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Await the params Promise first
    const resolvedParams = await params;
    const assignmentId = resolvedParams.id;
    
    // 1. Authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Authorization header is required' },
        { status: 401 }
      );
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const decoded = verifyToken(token);
    
    if (!decoded?.driver_id) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const driverId = decoded.driver_id;
    
    // 2. Parse request body
    const body = await request.json();
    const { status, notes, location, recipient_name, recipient_phone, recipient_signature } = body;

    // 3. Validate status
    const validStatuses = ['accepted', 'rejected', 'picked_up', 'out_for_delivery', 'delivered', 'failed'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      );
    }

    // 4. Get current assignment
    const { data: assignment, error: assignmentError } = await supabase
      .from('driver_assignments')
      .select('*, orders!inner(id, user_id, order_number, status)')
      .eq('id', assignmentId)
      .eq('driver_id', driverId)
      .single();

    if (assignmentError || !assignment) {
      console.error('Assignment not found:', assignmentError);
      return NextResponse.json(
        { error: 'Assignment not found' },
        { status: 404 }
      );
    }

    // 5. Prepare update data
    const updateData: any = {
      status,
      updated_at: new Date().toISOString()
    };

    // Add notes if provided
    if (notes) {
      updateData.notes = `${assignment.notes || ''}\n${notes}`.trim();
    }

    // Set timestamps based on status
    if (status === 'accepted') {
      updateData.driver_accepted_at = new Date().toISOString();
    } else if (status === 'rejected') {
      updateData.driver_rejected_at = new Date().toISOString();
    } else if (status === 'picked_up') {
      updateData.pickup_time = new Date().toISOString();
    } else if (status === 'delivered') {
      updateData.actual_delivery_time = new Date().toISOString();
      updateData.delivery_time = new Date().toISOString();
      
      // Add delivery proof if provided
      if (recipient_name) updateData.recipient_name = recipient_name;
      if (recipient_phone) updateData.recipient_phone = recipient_phone;
      if (recipient_signature) updateData.recipient_signature = recipient_signature;
    } else if (status === 'failed') {
      updateData.delivery_attempts = (assignment.delivery_attempts || 0) + 1;
      updateData.last_failed_at = new Date().toISOString();
    }

    // 6. Update assignment
    const { error: updateError } = await supabase
      .from('driver_assignments')
      .update(updateData)
      .eq('id', assignmentId);

    if (updateError) {
      console.error('Update error:', updateError);
      throw updateError;
    }

    // 7. Update order status - MUST use valid order statuses from the check constraint
    const orderStatusMap: Record<string, string> = {
      'accepted': 'processing',     // Maps to 'processing' (valid in orders table)
      'rejected': 'confirmed',      // Maps to 'confirmed' (valid in orders table)
      'picked_up': 'processing',    // Maps to 'processing' (valid in orders table)
      'out_for_delivery': 'shipped', // Maps to 'shipped' (valid in orders table)
      'delivered': 'delivered',     // Maps to 'delivered' (valid in orders table)
      'failed': 'processing'        // Maps to 'processing' (valid in orders table) - or 'confirmed'
    };

    const orderStatus = orderStatusMap[status] || 'processing';

    const { error: orderUpdateError } = await supabase
      .from('orders')
      .update({ 
        status: orderStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', assignment.orders.id);

    if (orderUpdateError) {
      console.error('Order update error:', orderUpdateError);
      throw orderUpdateError;
    }

    // 8. Add tracking entry
    const trackingStatusMap: Record<string, string> = {
      'accepted': 'driver_accepted',
      'rejected': 'driver_rejected',
      'picked_up': 'picked_up',
      'out_for_delivery': 'out_for_delivery',
      'delivered': 'delivered',
      'failed': 'delivery_failed'
    };

    const { error: trackingError } = await supabase
      .from('order_tracking')
      .insert({
        order_id: assignment.orders.id,
        tracking_status: trackingStatusMap[status] || status,
        notes: notes || `Driver updated status to ${status}`,
        latitude: location?.lat,
        longitude: location?.lng,
        updated_by_role: 'driver',
        updated_by_identifier: decoded.phone || driverId
      });

    if (trackingError) {
      console.error('Tracking error:', trackingError);
      throw trackingError;
    }

    // 9. Update driver location if provided
    const lat = location?.lat;
    const lng = location?.lng;
    
    if (lat && lng) {
      await supabase
        .from('driver_location_tracking')
        .insert({
          driver_id: driverId,
          order_id: assignment.orders.id,
          latitude: lat,
          longitude: lng,
          accuracy: location?.accuracy || 10,
          is_moving: status === 'out_for_delivery',
          created_at: new Date().toISOString()
        });
    }

    // 10. Return success response
    return NextResponse.json({
      success: true,
      message: `Status updated to ${status}`,
      data: {
        assignment_id: assignmentId,
        status: status,
        order_id: assignment.orders.id,
        order_status: orderStatus, // Include the actual order status
        updated_at: new Date().toISOString()
      }
    });

  } catch (error: any) {
    console.error('Status update error:', error);
    
    // Handle JWT errors
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Handle specific Supabase errors
    if (error.code === 'PGRST116') {
      return NextResponse.json(
        { error: 'Assignment not found or unauthorized' },
        { status: 404 }
      );
    }

    // Handle check constraint violations
    if (error.message && error.message.includes('violates check constraint')) {
      console.error('Check constraint violation:', error.message);
      return NextResponse.json(
        { 
          error: 'Invalid status value for order. Please check the allowed status values.',
          details: 'Allowed order statuses: pending, confirmed, processing, shipped, delivered, cancelled, returned, refunded'
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { 
        error: error.message || 'Failed to update status'
      },
      { status: 500 }
    );
  }
}