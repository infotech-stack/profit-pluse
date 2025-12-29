// app/api/driver/auth/route.ts
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
const JWT_SECRET = process.env.DRIVER_JWT_SECRET!;

// Helper function to verify JWT token
const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, JWT_SECRET) as any;
  } catch (error) {
    return null;
  }
};

// Helper function to remove sensitive fields from driver object
const sanitizeDriver = (driver: any) => {
  const { password, ...driverWithoutPassword } = driver;
  return driverWithoutPassword;
};

// Helper function to generate JWT token
const generateToken = (driver: any) => {
  return jwt.sign(
    { 
      driver_id: driver.id, 
      phone: driver.phone, 
      role: driver.role 
    },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
};

// -------- DRIVER LOGIN --------
export async function POST(request: NextRequest) {
  try {
    const { phone, password } = await request.json();

    // Validate required fields
    if (!phone || !password) {
      return NextResponse.json(
        { error: 'Phone and password are required' },
        { status: 400 }
      );
    }

    // Fetch driver from database
    const { data: driver, error } = await supabase
      .from('drivers')
      .select('*')
      .eq('phone', phone)
      .single();

    if (error || !driver) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 400 }
      );
    }

    // Check if driver is active
    if (driver.active_status !== 'active') {
      return NextResponse.json(
        { error: 'Account is inactive. Please contact support.' },
        { status: 403 }
      );
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, driver.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 400 }
      );
    }

    // Generate JWT token
    const token = generateToken(driver);

    return NextResponse.json({
      success: true,
      token,
      driver: sanitizeDriver(driver)
    });

  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Login failed. Please try again.' },
      { status: 500 }
    );
  }
}

// -------- GET DRIVER PROFILE --------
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
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Fetch driver profile
    const { data: driver, error } = await supabase
      .from('drivers')
      .select('*')
      .eq('id', decoded.driver_id)
      .single();

    if (error || !driver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      driver: sanitizeDriver(driver)
    });

  } catch (error: any) {
    console.error('Profile fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

// -------- UPDATE DRIVER PROFILE --------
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
    
    if (!decoded?.driver_id) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const updates = await request.json();

    // Fields that drivers are allowed to update
    const allowedUpdates = [
      'name',
      'email',
      'vehicle_type',
      'vehicle_number',
      'driver_license_no',
      'address',
      'city',
      'state',
      'pincode',
      'emergency_contact'
    ];

    // Filter updates to only include allowed fields
    const filteredUpdates: any = {};
    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined) {
        filteredUpdates[field] = updates[field];
      }
    });

    // If password is being updated, hash it
    if (updates.password) {
      filteredUpdates.password = await bcrypt.hash(updates.password, 10);
    }

    // Add update timestamp
    filteredUpdates.updated_at = new Date().toISOString();

    // Update driver profile
    const { data, error } = await supabase
      .from('drivers')
      .update(filteredUpdates)
      .eq('id', decoded.driver_id)
      .select('*');

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    if (!data?.[0]) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      driver: sanitizeDriver(data[0])
    });

  } catch (error: any) {
    console.error('Update profile error:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}