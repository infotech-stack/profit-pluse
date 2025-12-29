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

export async function POST(request: NextRequest) {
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

    const formData = await request.formData();
    const image = formData.get('image') as File;
    const type = formData.get('type') as string; // 'profile' or 'license'

    if (!image || !type) {
      return NextResponse.json(
        { error: 'Image and type are required' },
        { status: 400 }
      );
    }

    // Validate image type
    const allowedTypes = ['profile', 'license'];
    if (!allowedTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid image type. Must be "profile" or "license"' },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (!allowedMimeTypes.includes(image.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only JPEG, PNG, JPG, and WebP are allowed' },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (image.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 5MB' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const bytes = await image.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique filename
    const timestamp = Date.now();
    const fileExtension = image.name.split('.').pop();
    const fileName = `${type}_${decoded.driver_id}_${timestamp}.${fileExtension}`;
    const filePath = `drivers/${decoded.driver_id}/${fileName}`;

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('driver-uploads')
      .upload(filePath, buffer, {
        contentType: image.type,
        upsert: true
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return NextResponse.json(
        { error: 'Failed to upload image' },
        { status: 500 }
      );
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('driver-uploads')
      .getPublicUrl(filePath);

    // Update driver record with image URL
    const updateField = type === 'profile' ? 'profile_image' : 'license_image';
    
    const { error: updateError } = await supabase
      .from('drivers')
      .update({
        [updateField]: publicUrl,
        updated_at: new Date().toISOString()
      })
      .eq('id', decoded.driver_id);

    if (updateError) {
      console.error('Update error:', updateError);
      return NextResponse.json(
        { error: 'Failed to update driver record' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Image uploaded successfully',
      url: publicUrl,
      type: type
    });

  } catch (err: any) {
    console.error('Image upload error:', err);
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }
}