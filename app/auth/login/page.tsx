'use client';

import { signInWithPassword, signInWithOAuth, supabase } from '@/src/lib/supabase-client';
import { useAuthController } from '../auth-controller';
import { LoginForm } from '@/app/components/auth/login-form';
import { AuthLayout } from '@/app/components/auth/auth-layout';
import { SocialAuth } from '@/app/components/auth/social-auth';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

// Wrap the main component to handle suspense
export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600"></div>
      </div>
    }>
      <LoginPageContent />
    </Suspense>
  );
}

// Extract the content into a separate component
function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect'); // Get redirect URL if any
  const inviteRef = searchParams.get('ref'); // Get ref if coming from member link
  const purchaseSource = searchParams.get('purchase_source'); // Get purchase source if any
  
  const {
    authMode,
    setAuthMode,
    loading,
    setLoading,
    message,
    showMessage,
    loginForm,
    setLoginForm,
  } = useAuthController({ initialMode: 'login' });

  const [activeAction, setActiveAction] = useState<'login' | 'google' | 'github' | null>(null);

 const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);
  setActiveAction('login');

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginForm.email,
      password: loginForm.password,
    });

    if (error) throw error;
    
    // Check if user is suspended immediately after login
    if (data.user?.user_metadata?.is_suspended) {
      // Sign them out immediately
      await supabase.auth.signOut();
      showMessage('error', 'Your account has been suspended. Please contact support.');
      return;
    }
    
    showMessage('success', 'Login successful! Redirecting...');
    
    // Redirect to original page if exists, otherwise to dashboard
    setTimeout(() => {
      if (redirect) {
        router.push(decodeURIComponent(redirect));
      } else {
        router.push('/dashboard');
      }
    }, 1000);
    
  } catch (error: any) {
    showMessage('error', error.message || 'Login failed');
  } finally {
    setLoading(false);
    setActiveAction(null);
  }
};

  const handleSocialLogin = async (provider: 'google' | 'github') => {
    setLoading(true);
    setActiveAction(provider);

    try {
      const { error } = await signInWithOAuth(provider);

      if (error) {
        console.error('OAuth error:', error);
        throw error;
      }
      
    } catch (error: any) {
      console.error('Social login catch:', error);
      showMessage('error', error.message || `${provider} login failed`);
      setLoading(false);
      setActiveAction(null);
    }
  };

  // Handle signup navigation with ALL parameters
  const handleSwitchToSignup = () => {
    // Build the signup URL
    const params = new URLSearchParams();
    
    // ALWAYS preserve the current URL parameters
    const currentParams = new URLSearchParams(window.location.search);
    
    // Copy ALL parameters from current URL to signup URL
    currentParams.forEach((value, key) => {
      params.append(key, value);
    });
    
    // Build the final URL
    const signupUrl = `/auth/signup${params.toString() ? `?${params.toString()}` : ''}`;
    
    router.push(signupUrl);
  };

  return (
    <AuthLayout 
      title="Welcome Back" 
      subtitle="Sign in to your account to continue"
      message={message}
    >
      <SocialAuth
        onGoogleLogin={() => handleSocialLogin('google')}
        onGithubLogin={() => handleSocialLogin('github')}
        loading={loading}
        activeProvider={activeAction as 'google' | 'github'}
      />

      <LoginForm
        formData={loginForm}
        onChange={(field, value) => setLoginForm((prev: any) => ({ ...prev, [field]: value }))}
        onSubmit={handleLogin}
        loading={loading && activeAction === 'login'}
        onSwitchToSignup={handleSwitchToSignup}
      />
    </AuthLayout>
  );
}