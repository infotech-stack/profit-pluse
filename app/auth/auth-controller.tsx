'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/lib/auth-context';
import { LoginFormData, Message, SignupFormData } from './types';


interface AuthControllerProps {
  initialMode?: 'login' | 'signup' | 'role-selection';
  inviterRef?: string;
}

export function useAuthController({ initialMode = 'login', inviterRef }: AuthControllerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, userRole } = useAuth();

  // State
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'verification' | 'role-selection'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  // Invite info
  const [inviteRef, setInviteRef] = useState<string | null>(inviterRef || null);
  const [inviterName, setInviterName] = useState<string | null>(null);
  const [hasFetchedInviter, setHasFetchedInviter] = useState(false);

  // Form state
  const [loginForm, setLoginForm] = useState<LoginFormData>({
    email: '',
    password: '',
  });

  const [signupForm, setSignupForm] = useState<SignupFormData>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'customer',
  });

  // Redirect if authenticated
  useEffect(() => {
    if (isAuthenticated && userRole) {
      if (userRole === 'customer') {
        router.push('/dashboard/customer');
      } else if (userRole === 'admin') {
        router.push('/dashboard/admin');
      } else {
        router.push('/dashboard/member');
      }
    }
  }, [isAuthenticated, userRole, router]);

  // Fetch inviter name
  const fetchInviter = async (ref: string) => {
    try {
      const res = await fetch(`/api/inviter/${ref}`);
      if (res.ok) {
        const json = await res.json();
        setInviterName(json.inviterName);
      }
    } catch (error) {
      console.error("Error fetching inviter:", error);
    } finally {
      setHasFetchedInviter(true);
    }
  };

  // Read URL parameters
  useEffect(() => {
    const ref = searchParams.get("ref");
    const mode = searchParams.get("mode");

    if (ref) {
      setInviteRef(ref);
      setAuthMode('signup');
      fetchInviter(ref);
    } else if (mode === 'signup') {
      setAuthMode('signup');
    }
  }, [searchParams]);

  // Message helper
  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  return {
    authMode,
    setAuthMode,
    loading,
    setLoading,
    message,
    showMessage,
    loginForm,
    setLoginForm,
    signupForm,
    setSignupForm,
    inviteRef,
    inviterName,
    hasFetchedInviter,
  };
}