// app/api/profile/route.ts
import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/src/lib/supabase-server';

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authorization token' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    
    // Create the admin client instance
    const supabaseServer = createSupabaseAdminClient();
    
    const { data: { user }, error } = await supabaseServer.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Get Google profile picture if available
    let avatarUrl = user.user_metadata?.avatar_url || 
                   user.user_metadata?.picture || 
                   user.user_metadata?.avatar;

    // If no avatar URL but user has Google OAuth data, construct Google profile URL
    if (!avatarUrl && user.user_metadata?.provider === 'google') {
      // Google OAuth usually provides picture in user_metadata
      avatarUrl = user.user_metadata.picture;
    }

    // Construct profile response
    const profile = {
      id: user.id,
      email: user.email,
      phone: user.phone,
      full_name: user.user_metadata?.full_name || user.user_metadata?.name || null,
      avatar_url: avatarUrl,
      email_verified: !!user.email_confirmed_at,
      phone_verified: !!user.phone_confirmed_at,
      role: user.user_metadata?.role || 'user',
      created_at: user.created_at,
      last_sign_in_at: user.last_sign_in_at,
      updated_at: user.updated_at,
      providers: user.app_metadata?.providers || []
    };

    return NextResponse.json({ profile });
  } catch (error) {
    console.error('Profile fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No authorization token' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    
    // Create the admin client instance
    const supabaseServer = createSupabaseAdminClient();
    
    const { data: { user }, error: userError } = await supabaseServer.auth.getUser(token);
    
    if (userError || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const { full_name, phone, avatar_url } = body;

    // Update user metadata using admin client
    const { data, error } = await supabaseServer.auth.admin.updateUserById(
      user.id,
      { 
        user_metadata: {
          ...(full_name !== undefined && { full_name }),
          ...(phone !== undefined && { phone }),
          ...(avatar_url !== undefined && { avatar_url })
        }
      }
    );

    if (error) {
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