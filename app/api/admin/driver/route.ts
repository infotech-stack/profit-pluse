import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Admin Auth middleware
async function adminAuth(request: NextRequest) {
  const token = request.headers.get('authorization')?.split(' ')[1];
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { data: { user } } = await supabase.auth.getUser(token);
    
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { data: admin, error: adminError } = await supabase
      .from('admin_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (adminError || !admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return { user, admin };
  } catch (err) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
}

// -------- CREATE DRIVER --------
export async function POST(request: NextRequest) {
  try {
    const auth = await adminAuth(request);
    if (auth instanceof NextResponse) return auth;

    // Check if this is a form data request (image upload) or JSON request (driver creation)
    const contentType = request.headers.get('content-type') || '';

    // Handle image upload (form data)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const driverId = formData.get('driverId') as string;
      const type = formData.get('type') as string;
      const file = formData.get('file') as File;

      if (!driverId || !type || !file) {
        return NextResponse.json(
          { error: 'driverId, type, and file are required' },
          { status: 400 }
        );
      }

      if (type !== 'profile' && type !== 'license') {
        return NextResponse.json(
          { error: 'Type must be "profile" or "license"' },
          { status: 400 }
        );
      }

      const bucket = type === 'license' ? 'driver-license-images' : 'driver-profile-images';
      
      // Keep the original file extension
      const fileExtension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${type}.${fileExtension}`;
      const path = `${driverId}/${fileName}`;
      
      // Convert file to buffer
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, buffer, {
          upsert: true,
          contentType: file.type
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        return NextResponse.json({ error: uploadError.message }, { status: 400 });
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(path);

      // Update driver record
      const updateField = type === 'license' ? 'license_image' : 'profile_image';
      const { error: updateError } = await supabase
        .from('drivers')
        .update({ 
          [updateField]: publicUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', driverId);

      if (updateError) {
        console.error('Update error:', updateError);
        return NextResponse.json({ error: updateError.message }, { status: 400 });
      }

      return NextResponse.json({ 
        success: true,
        message: `${type} uploaded successfully`, 
        path,
        url: publicUrl 
      });
    } 
    // Handle driver creation (JSON)
    else {
      const body = await request.json();
      const { 
        name, 
        phone, 
        password, 
        vehicle_type = 'none', 
        vehicle_number, 
        driver_license_no,
        address_line1,
        address_line2,
        city,
        state,
        pincode,
        country = 'India'
      } = body;

      // Validate required fields
      if (!name || !phone || !password) {
        return NextResponse.json(
          { error: 'Name, phone, and password are required' },
          { status: 400 }
        );
      }

      // Check if phone already exists
      const { data: existingDriver } = await supabase
        .from('drivers')
        .select('id')
        .eq('phone', phone)
        .single();

      if (existingDriver) {
        return NextResponse.json(
          { error: 'Driver with this phone number already exists' },
          { status: 400 }
        );
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const { data, error } = await supabase
        .from('drivers')
        .insert([{
          name,
          phone,
          password: hashedPassword,
          login_type: 'password',
          role: 'driver',
          active_status: 'active',
          vehicle_type,
          vehicle_number,
          driver_license_no,
          address_line1,
          address_line2,
          city,
          state,
          pincode,
          country
        }])
        .select();

      if (error) {
        console.error('Supabase error:', error);
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({ 
        success: true,
        message: 'Driver created successfully',
        driver: data[0] 
      }, { status: 201 });
    }
  } catch (err: any) {
    console.error('Server error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// -------- GET ALL DRIVERS WITH FULL DETAILS --------
export async function GET(request: NextRequest) {
  try {
    const auth = await adminAuth(request);
    if (auth instanceof NextResponse) return auth;

    // Fetch all drivers
    const { data: drivers, error: driversError } = await supabase
      .from('drivers')
      .select('*')
      .order('created_at', { ascending: false });

    if (driversError) {
      return NextResponse.json(
        { error: 'Failed to fetch drivers', details: driversError.message },
        { status: 400 }
      );
    }

    // Enhance each driver with additional data
    const enrichedDrivers = await Promise.all(
      drivers.map(async (driver) => {
        // Assignment stats
        const { data: assignments } = await supabase
          .from('driver_assignments')
          .select(`
            id,
            status,
            actual_delivery_time
          `)
          .eq('driver_id', driver.id);

        const totalAssigned = assignments?.length || 0;
        const totalDelivered = assignments?.filter(a => a.status === 'delivered').length || 0;
        const totalFailed = assignments?.filter(a => a.status === 'failed').length || 0;
        const activeOrders = assignments?.filter(a =>
          ['assigned', 'accepted', 'picked_up', 'out_for_delivery'].includes(a.status)
        ).length || 0;

        const lastDeliveryTime =
          assignments
            ?.filter(a => a.actual_delivery_time)
            ?.sort(
              (a, b) =>
                new Date(b.actual_delivery_time!).getTime() -
                new Date(a.actual_delivery_time!).getTime()
            )[0]?.actual_delivery_time || null;

        // Current status
        let currentStatus = 'idle';
        if (activeOrders > 0) {
          const activeAssignment = assignments?.find(a =>
            ['assigned', 'accepted', 'picked_up', 'out_for_delivery'].includes(a.status)
          );
          currentStatus = activeAssignment?.status || 'processing';
        }

        // Last tracking status
        let lastTrackingStatus = null;
        if (assignments && assignments.length > 0) {
          const { data: tracking } = await supabase
            .from('order_tracking')
            .select('tracking_status')
            .in(
              'order_id',
              assignments.map(a => a.id)
            )
            .order('created_at', { ascending: false })
            .limit(1);
          lastTrackingStatus = tracking?.[0]?.tracking_status || null;
        }

        // Profile image - check storage if not in database
        let profileImage = driver.profile_image;
        if (!profileImage) {
          try {
            const { data: files } = await supabase.storage
              .from('driver-profile-images')
              .list(driver.id);

            if (files && files.length > 0) {
              // Find the profile file (could be profile.jpg, profile.png, etc.)
              const profileFile = files.find(f => 
                f.name.startsWith('profile.')
              );
              if (profileFile) {
                const { data } = supabase.storage
                  .from('driver-profile-images')
                  .getPublicUrl(`${driver.id}/${profileFile.name}`);
                profileImage = data.publicUrl;
              }
            }
          } catch (storageError) {
            console.error('Error fetching profile image:', storageError);
          }
        }

        // License image - check storage if not in database
        let licenseImage = driver.license_image;
        if (!licenseImage) {
          try {
            const { data: files } = await supabase.storage
              .from('driver-license-images')
              .list(driver.id);

            if (files && files.length > 0) {
              // Find the license file (could be license.jpg, license.png, etc.)
              const licenseFile = files.find(f => 
                f.name.startsWith('license.')
              );
              if (licenseFile) {
                const { data } = supabase.storage
                  .from('driver-license-images')
                  .getPublicUrl(`${driver.id}/${licenseFile.name}`);
                licenseImage = data.publicUrl;
              }
            }
          } catch (storageError) {
            console.error('Error fetching license image:', storageError);
          }
        }

        return {
          ...driver,
          profile_image: profileImage,
          license_image: licenseImage,
          total_assigned_orders: totalAssigned,
          total_delivered_orders: totalDelivered,
          total_failed_orders: totalFailed,
          active_orders_count: activeOrders,
          current_status: currentStatus,
          last_delivery_time: lastDeliveryTime,
          last_tracking_status: lastTrackingStatus
        };
      })
    );

    return NextResponse.json({
      success: true,
      total: enrichedDrivers.length,
      drivers: enrichedDrivers
    });

  } catch (err: any) {
    console.error('Driver GET error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// -------- UPDATE DRIVER --------

// -------- UPDATE DRIVER --------
export async function PUT(request: NextRequest) {
  try {
    const auth = await adminAuth(request);
    if (auth instanceof NextResponse) return auth;

    // Check if this is form data (image upload) or JSON (driver update)
    const contentType = request.headers.get('content-type') || '';
    
    // Handle image upload (form data)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const driverId = formData.get('driverId') as string;
      const type = formData.get('type') as string;
      const file = formData.get('file') as File;

      if (!driverId || !type || !file) {
        return NextResponse.json(
          { error: 'driverId, type, and file are required' },
          { status: 400 }
        );
      }

      if (type !== 'profile' && type !== 'license') {
        return NextResponse.json(
          { error: 'Type must be "profile" or "license"' },
          { status: 400 }
        );
      }

      const bucket = type === 'license' ? 'driver-license-images' : 'driver-profile-images';
      
      // Keep the original file extension
      const fileExtension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${type}.${fileExtension}`;
      const path = `${driverId}/${fileName}`;
      
      // Convert file to buffer
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, buffer, {
          upsert: true,
          contentType: file.type
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        return NextResponse.json({ error: uploadError.message }, { status: 400 });
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(path);

      // Update driver record
      const updateField = type === 'license' ? 'license_image' : 'profile_image';
      const { error: updateError } = await supabase
        .from('drivers')
        .update({ 
          [updateField]: publicUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', driverId);

      if (updateError) {
        console.error('Update error:', updateError);
        return NextResponse.json({ error: updateError.message }, { status: 400 });
      }

      return NextResponse.json({ 
        success: true,
        message: `${type} uploaded successfully`, 
        path,
        url: publicUrl 
      });
    }
    
    // Handle JSON updates (driver data)
    else {
      const body = await request.json();
      const { id, ...updates } = body;

      if (!id) {
        return NextResponse.json(
          { error: 'Driver ID is required' },
          { status: 400 }
        );
      }

      // Check if driver exists
      const { data: existingDriver } = await supabase
        .from('drivers')
        .select('id')
        .eq('id', id)
        .single();

      if (!existingDriver) {
        return NextResponse.json({ error: 'Driver not found' }, { status: 404 });
      }

      // If updating phone, check for duplicates
      if (updates.phone) {
        const { data: duplicateDriver } = await supabase
          .from('drivers')
          .select('id')
          .eq('phone', updates.phone)
          .neq('id', id)
          .single();

        if (duplicateDriver) {
          return NextResponse.json(
            { error: 'Another driver with this phone number already exists' },
            { status: 400 }
          );
        }
      }

      // Hash password if provided
      if (updates.password) {
        updates.password = await bcrypt.hash(updates.password, 10);
      }

      // Remove undefined or null values
      const cleanUpdates = Object.fromEntries(
        Object.entries(updates).filter(([_, value]) => value !== undefined && value !== null)
      );

      // Add updated_at timestamp
      cleanUpdates.updated_at = new Date().toISOString();

      const { data, error } = await supabase
        .from('drivers')
        .update(cleanUpdates)
        .eq('id', id)
        .select();

      if (error) {
        console.error('Update error:', error);
        return NextResponse.json({ 
          error: 'Failed to update driver',
          details: error.message 
        }, { status: 400 });
      }

      return NextResponse.json({ 
        success: true,
        message: 'Driver updated successfully',
        driver: data[0] 
      });
    }
  } catch (err: any) {
    console.error('Server error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// -------- DELETE DRIVER --------
export async function DELETE(request: NextRequest) {
  try {
    const auth = await adminAuth(request);
    if (auth instanceof NextResponse) return auth;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }

    // First, delete images from storage
    try {
      // Delete profile images
      const { data: profileFiles } = await supabase.storage
        .from('driver-profile-images')
        .list(id);

      if (profileFiles && profileFiles.length > 0) {
        const filesToRemove = profileFiles.map(file => `${id}/${file.name}`);
        await supabase.storage
          .from('driver-profile-images')
          .remove(filesToRemove);
      }

      // Delete license images
      const { data: licenseFiles } = await supabase.storage
        .from('driver-license-images')
        .list(id);

      if (licenseFiles && licenseFiles.length > 0) {
        const filesToRemove = licenseFiles.map(file => `${id}/${file.name}`);
        await supabase.storage
          .from('driver-license-images')
          .remove(filesToRemove);
      }
    } catch (storageError) {
      console.error('Error deleting images from storage:', storageError);
      // Continue with driver deletion even if storage cleanup fails
    }

    // Delete the driver record
    const { data, error } = await supabase
      .from('drivers')
      .delete()
      .eq('id', id)
      .select();

    if (error) {
      console.error('Delete error:', error);
      return NextResponse.json({ 
        error: 'Failed to delete driver',
        details: error.message 
      }, { status: 400 });
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ error: 'Driver not found' }, { status: 404 });
    }

    return NextResponse.json({ 
      success: true,
      message: 'Driver deleted successfully', 
      driver: data[0] 
    });
  } catch (err: any) {
    console.error('Server error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}