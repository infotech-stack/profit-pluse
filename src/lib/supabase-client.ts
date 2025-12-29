// src/lib/supabase-client.ts - FIXED
import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

// Export helpers
export const signInWithPassword = supabase.auth.signInWithPassword.bind(supabase.auth);
export const signUp = supabase.auth.signUp.bind(supabase.auth);
export const verifyOtp = supabase.auth.verifyOtp.bind(supabase.auth);
export const signOut = supabase.auth.signOut.bind(supabase.auth);

// FIXED: OAuth Helper - Store data in sessionStorage instead
export const signInWithOAuth = async (
  provider: 'google' | 'github', 
  role?: string, 
  inviteRef?: string
) => {
  // Store the role and inviteRef in sessionStorage before OAuth redirect
  if (role) {
    sessionStorage.setItem('oauth_role', role);
  }
  if (inviteRef) {
    sessionStorage.setItem('oauth_invite_ref', inviteRef);
  }
  
  // Store the current path for redirect back
  const currentPath = window.location.pathname;
  sessionStorage.setItem('oauth_redirect_path', currentPath);

  return supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });
};