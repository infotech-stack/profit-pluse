import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);
const JWT_SECRET = process.env.DRIVER_JWT_SECRET!;

// Middleware to authenticate driver
async function authenticateDriver(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader) {
    return NextResponse.json(
      { error: 'Authorization header is required' },
      { status: 401 }
    );
  }

  const token = authHeader.replace('Bearer ', '').trim();
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
    if (!decoded || !decoded.driver_id) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    return { decoded, driverId: decoded.driver_id };
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Invalid or expired token' },
      { status: 401 }
    );
  }
}

// -------- GET DRIVER DASHBOARD DATA --------
export async function GET(request: NextRequest) {
  const auth = await authenticateDriver(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { driverId } = auth;

    // Get driver's active trips, stats, etc.
    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .select('*')
      .eq('id', driverId)
      .single();

    if (driverError) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }

    // Get active trips for this driver
    const { data: activeTrips, error: tripsError } = await supabase
      .from('trips')
      .select('*')
      .eq('driver_id', driverId)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    // Get driver statistics
    const { data: completedTrips } = await supabase
      .from('trips')
      .select('id')
      .eq('driver_id', driverId)
      .eq('status', 'completed');

    // Remove password from response
    const { password, ...driverWithoutPassword } = driver;

    return NextResponse.json({
      success: true,
      driver: driverWithoutPassword,
      activeTrips: activeTrips || [],
      stats: {
        totalTrips: completedTrips?.length || 0,
        activeTrips: activeTrips?.length || 0,
        rating: driver.rating || 0
      }
    });

  } catch (err: any) {
    console.error('Dashboard error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// -------- CHANGE DRIVER STATUS --------
export async function PUT(request: NextRequest) {
  const auth = await authenticateDriver(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { driverId } = auth;
    const body = await request.json();
    const { status, location } = body;

    const updates: any = {};
    
    if (status) {
      updates.working_status = status;
    }
    
    if (location) {
      updates.current_location = location;
      updates.last_location_update = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('drivers')
      .update(updates)
      .eq('id', driverId)
      .select('*');

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    const { password, ...updatedDriver } = data[0];

    return NextResponse.json({
      success: true,
      message: 'Status updated successfully',
      driver: updatedDriver
    });

  } catch (err: any) {
    console.error('Status update error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}