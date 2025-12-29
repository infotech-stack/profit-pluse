// src/lib/auth-context.tsx (updated)
'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from './supabase-client';
import { useRouter } from 'next/navigation';

type UserRole = 'admin' | 'member' | 'customer';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  isAuthenticated: boolean;
  userRole: UserRole;
  accessToken: string | null; // Add this
  refreshToken: () => Promise<Session | null>; // Add this
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState<UserRole>('customer');
  const [accessToken, setAccessToken] = useState<string | null>(null); // Store token
  const router = useRouter();

  const getUserRole = (user: User | null): UserRole => {
    if (!user) return 'customer';
    const role = user.user_metadata?.role;
    if (role === 'admin') return 'admin';
    if (role === 'member') return 'member';
    return 'customer';
  };

  // Function to refresh session
  const refreshToken = async (): Promise<Session | null> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);
      setAccessToken(session?.access_token ?? null);
      setUserRole(getUserRole(session?.user ?? null));
      return session;
    } catch (error) {
      console.error('Error refreshing token:', error);
      return null;
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
        setUser(session?.user ?? null);
        setAccessToken(session?.access_token ?? null);
        setUserRole(getUserRole(session?.user ?? null));
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setAccessToken(session?.access_token ?? null);
        setUserRole(getUserRole(session?.user ?? null));
        setIsLoading(false);

        if (event === 'SIGNED_OUT') {
          router.push('/auth/login');
        } else if (event === 'TOKEN_REFRESHED') {
          // Token was refreshed, update it
          setAccessToken(session?.access_token ?? null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/auth/login');
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isLoading,
      signOut: handleSignOut,
      isAuthenticated: !!user,
      userRole,
      accessToken, // Provide token
      refreshToken, // Provide refresh function
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within AuthProvider');
  return context;
};