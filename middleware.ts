// middleware.ts - FIXED VERSION
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Refresh session
  const { data: { user } } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const searchParams = request.nextUrl.searchParams;
  const refParam = searchParams.get('ref');
  const redirectParam = searchParams.get('redirect');

  /**
   * 1. AUTH ROUTES
   */
  if (path.startsWith('/auth')) {
    // If user is already logged in, redirect based on redirect param
    if (user) {
      // Check if there's a redirect parameter
      if (redirectParam) {
        // User is authenticated and has redirect param → go to checkout
        const decodedRedirect = decodeURIComponent(redirectParam);
        return NextResponse.redirect(new URL(decodedRedirect, request.url));
      } else {
        // No redirect param → go to appropriate dashboard
        const role = user.user_metadata?.role || 'member';
        return NextResponse.redirect(new URL(`/dashboard/${role}`, request.url));
      }
    }
  }

  /**
   * 2. PROTECTED ROUTES (dashboard)
   */
  if (path.startsWith('/dashboard')) {
    // If not logged in → go to auth page with redirect back
    if (!user) {
      const authUrl = new URL('/auth/login', request.url);
      authUrl.searchParams.set('redirect', path + searchParams.toString());
      return NextResponse.redirect(authUrl);
    }

    const role = user.user_metadata?.role || 'member';

    // If user opens just /dashboard → send to their area
    if (path === '/dashboard') {
      return NextResponse.redirect(new URL(`/dashboard/${role}`, request.url));
    }

    // Restrict dashboard access based on role
    if (role !== 'admin' && path.startsWith('/dashboard/admin')) {
      return NextResponse.redirect(new URL('/dashboard/member', request.url));
    }

    if (role === 'admin' && path.startsWith('/dashboard/member')) {
      return NextResponse.redirect(new URL('/dashboard/admin', request.url));
    }

    if (role === 'customer' && (path.startsWith('/dashboard/admin') || path.startsWith('/dashboard/member'))) {
      return NextResponse.redirect(new URL('/dashboard/customer', request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/auth/:path*',
  ],
};