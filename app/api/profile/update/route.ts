// app/api/profile/update/route.ts
import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/src/lib/supabase-server';

export async function PUT(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authorization token' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const updateData = await request.json();

    // Create the admin client instance
    const supabaseServer = createSupabaseAdminClient();

    // Verify the token and get user
    const { data: { user }, error: userError } = await supabaseServer.auth.getUser(token);
    
    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Prepare metadata update
    const metadataUpdate: any = {};
    if (updateData.full_name !== undefined) metadataUpdate.full_name = updateData.full_name;
    if (updateData.phone !== undefined) metadataUpdate.phone = updateData.phone;
    if (updateData.avatar_url !== undefined) metadataUpdate.avatar_url = updateData.avatar_url;

    // Update user using admin client (no need for user session)
    const { data, error } = await supabaseServer.auth.admin.updateUserById(
      user.id,
      { user_metadata: metadataUpdate }
    );

    if (error) {
      console.error('Update error:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ 
      message: 'Profile updated successfully', 
      user: data.user 
    });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}