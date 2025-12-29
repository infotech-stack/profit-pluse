import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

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

export async function POST(request: NextRequest) {
  try {
    const auth = await adminAuth(request);
    if (auth instanceof NextResponse) return auth;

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
    
    // Keep the original file extension or use jpg as fallback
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

    // Update driver record - ONLY update the image URL field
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
  } catch (err: any) {
    console.error('Server error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}