// app/api/admin/create/route.ts
import { createSupabaseAdminClient } from '@/src/lib/supabase-server';
import { NextRequest, NextResponse } from 'next/server';

interface CreateAdminRequest {
  email: string;
  password: string;
  full_name: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateAdminRequest = await request.json();
    const { email, password, full_name } = body;

    // Validate input
    if (!email || !password || !full_name) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    const supabaseAdmin = createSupabaseAdminClient();

    // Step 1: Create user - Supabase will handle email verification automatically
    const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: false, // This triggers verification email
      user_metadata: {
        role: 'admin',
        full_name: full_name
      }
    });

    if (createError) {
      console.error('Error creating admin user:', createError);
      return NextResponse.json(
        { error: createError.message },
        { status: 400 }
      );
    }

    // Step 2: Add to admin_profiles table
    const { error: profileError } = await supabaseAdmin
      .from('admin_profiles')
      .insert({
        user_id: userData.user.id,
        email: email,
        full_name: full_name,
        role: 'admin'
      });

    if (profileError) {
      console.error('Error creating admin profile:', profileError);
      // Rollback: delete the auth user if profile creation fails
      await supabaseAdmin.auth.admin.deleteUser(userData.user.id);
      return NextResponse.json(
        { error: 'Failed to create admin profile' },
        { status: 400 }
      );
    }

    // Step 3: Manually trigger verification email if not sent automatically
    try {
      const { error: resendError } = await supabaseAdmin.auth.resend({
        type: 'signup',
        email: email,
        options: {
          emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL }/auth/callback`
        }
      });

      if (resendError) {
        console.error('Error resending verification email:', resendError);
      } else {
        console.log('Verification email ');
      }
    } catch (emailError) {
      console.error('Error in email sending process:', emailError);
    }

    return NextResponse.json({
      success: true,
      message: 'Admin created successfully. Verification email has been sent.',
      user: {
        id: userData.user.id,
        email: userData.user.email
      }
    });

  } catch (error) {
    console.error('Server error creating admin:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}