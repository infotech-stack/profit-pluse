// app/api/driver/location/route.ts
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

export async function POST(request: NextRequest) {
  try {
    // Authentication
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
    
    // Parse request body
    const body = await request.json();
    const { 
      order_id, 
      latitude, 
      longitude, 
      accuracy, 
      speed, 
      heading, 
      battery_level 
    } = body;

    // Validate required fields
    if (!latitude || !longitude) {
      return NextResponse.json(
        { error: 'Latitude and longitude are required' },
        { status: 400 }
      );
    }

    // Validate numeric ranges
    if (latitude < -90 || latitude > 90) {
      return NextResponse.json(
        { error: 'Invalid latitude value' },
        { status: 400 }
      );
    }

    if (longitude < -180 || longitude > 180) {
      return NextResponse.json(
        { error: 'Invalid longitude value' },
        { status: 400 }
      );
    }

    // Get current active assignment for this driver
    let currentOrderId = order_id;
    
    if (!currentOrderId) {
      const { data: activeAssignment } = await supabase
        .from('driver_assignments')
        .select('order_id')
        .eq('driver_id', driverId)
        .in('status', ['accepted', 'picked_up', 'out_for_delivery'])
        .order('assigned_at', { ascending: false })
        .limit(1)
        .single();

      if (activeAssignment) {
        currentOrderId = activeAssignment.order_id;
      }
    }

    // Insert location tracking
    const { data: locationData, error: locationError } = await supabase
      .from('driver_location_tracking')
      .insert({
        driver_id: driverId,
        order_id: currentOrderId,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        accuracy: accuracy ? parseFloat(accuracy) : null,
        speed: speed ? parseFloat(speed) : null,
        heading: heading ? parseFloat(heading) : null,
        battery_level: battery_level ? parseInt(battery_level) : null,
        is_moving: speed ? parseFloat(speed) > 0 : false,
        created_at: new Date().toISOString()
      })
      .select('*')
      .single();

    if (locationError) {
      console.error('Location tracking error:', locationError);
      throw locationError;
    }

    // If order_id is provided and driver is actively delivering, add tracking entry
    if (currentOrderId) {
      // Check if this order is currently being delivered
      const { data: assignment } = await supabase
        .from('driver_assignments')
        .select('status')
        .eq('driver_id', driverId)
        .eq('order_id', currentOrderId)
        .in('status', ['picked_up', 'out_for_delivery'])
        .single();

      if (assignment) {
        // Add order tracking entry for customer/admin
        await supabase
          .from('order_tracking')
          .insert({
            order_id: currentOrderId,
            tracking_status: 'reached_location',
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            notes: 'Driver location updated',
            updated_by_role: 'driver',
            updated_by_identifier: decoded.phone || driverId
          });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Location updated successfully',
      data: locationData
    });

  } catch (error: any) {
    console.error('Location update error:', error);
    
    // Handle JWT errors
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { 
        error: error.message || 'Failed to update location'
      },
      { status: 500 }
    );
  }
}

// GET endpoint to get driver's current location
export async function GET(request: NextRequest) {
  try {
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
    
    // Get latest location
    const { data: location, error } = await supabase
      .from('driver_location_tracking')
      .select('*')
      .eq('driver_id', driverId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      throw error;
    }

    return NextResponse.json({
      success: true,
      location: location || null
    });

  } catch (error: any) {
    console.error('Get location error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { 
        error: error.message || 'Failed to get location'
      },
      { status: 500 }
    );
  }
}