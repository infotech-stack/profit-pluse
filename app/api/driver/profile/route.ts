import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);
const JWT_SECRET = process.env.DRIVER_JWT_SECRET!;

// Helper function to verify JWT token
const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch (error) {
    return null;
  }
};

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
    
    if (!decoded || !decoded.driver_id) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Fetch driver profile
    const { data: driver, error } = await supabase
      .from('drivers')
      .select(`
        id,
        name,
        phone,
        password,
        login_type,
        active_status,
        vehicle_type,
        vehicle_number,
        driver_license_no,
        profile_image,
        license_image,
        role,
        address_line1,
        address_line2,
        city,
        state,
        pincode,
        country,
        created_at,
        updated_at
      `)
      .eq('id', decoded.driver_id)
      .single();

    if (error || !driver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }

    // Remove password from response
    const { password, ...driverWithoutPassword } = driver;

    return NextResponse.json({
      success: true,
      driver: driverWithoutPassword
    });

  } catch (err: any) {
    console.error('Profile fetch error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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
    
    if (!decoded || !decoded.driver_id) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = await request.json();
    
    // Define allowed fields for update (based on your table structure)
    const allowedUpdates = [
      'name',
      'vehicle_type',
      'vehicle_number',
      'driver_license_no'
    ];

    // Filter updates to only include allowed fields
    const updates: Record<string, any> = {};
    allowedUpdates.forEach(field => {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    });

    // Don't allow updating phone or role
    if (body.phone !== undefined) {
      return NextResponse.json(
        { error: 'Phone number cannot be updated' },
        { status: 400 }
      );
    }

    if (body.role !== undefined) {
      return NextResponse.json(
        { error: 'Role cannot be updated' },
        { status: 400 }
      );
    }

    // If password is being updated, validate it
    if (body.password) {
      if (body.password.length < 6) {
        return NextResponse.json(
          { error: 'Password must be at least 6 characters' },
          { status: 400 }
        );
      }
      updates.password = body.password;
    }

    // Add update timestamp
    updates.updated_at = new Date().toISOString();

    // Update driver profile
    const { data, error } = await supabase
      .from('drivers')
      .update(updates)
      .eq('id', decoded.driver_id)
      .select(`
        id,
        name,
        phone,
        login_type,
        active_status,
        vehicle_type,
        vehicle_number,
        driver_license_no,
        profile_image,
        license_image,
        role,
        address_line1,
        address_line2,
        city,
        state,
        pincode,
        country,
        created_at,
        updated_at
      `)
      .single();

    if (error) {
      console.error('Profile update error:', error);
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      driver: data
    });

  } catch (err: any) {
    console.error('Profile update error:', err);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}