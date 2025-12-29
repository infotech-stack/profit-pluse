// app/auth/callback/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@/src/lib/supabase-server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');

  if (code) {
    const supabase = await createClient();
    
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    
    if (!error && data.user) {
      // We can't access sessionStorage here as it's server-side
      // The role will be updated client-side after redirect
      
      const forwardedHost = request.headers.get('x-forwarded-host'); 
      const isLocalEnv = process.env.NODE_ENV === 'development';
      const next = '/dashboard'; // Default redirect
      
      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${next}`);
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${next}`);
      } else {
        return NextResponse.redirect(`${origin}${next}`);
      }
    } else {
      console.error('OAuth Callback Error:', error);
    }
  }

  return NextResponse.redirect(`${origin}/auth?error=AuthCodeError`);
}