'use client';

import { signInWithOAuth, signUp, verifyOtp } from '@/src/lib/supabase-client';
import { useAuthController } from '../auth-controller';
import { AuthLayout } from '@/app/components/auth/auth-layout';
import { RoleSelection } from '@/app/components/auth/role-selection';
import { SignupForm } from '@/app/components/auth/signup-form';
import { useRouter, useSearchParams } from 'next/navigation';
import { SocialAuth } from '@/app/components/auth/social-auth';
import { useEffect, useState, Suspense } from 'react';
import { VerificationForm } from '@/app/components/auth/verification-form';

// Main export with Suspense wrapper
export default function SignupPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <SignupPageContent />
    </Suspense>
  );
}

// Loading spinner component
function LoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600"></div>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>
  );
}

// Content component that uses useSearchParams
function SignupPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteRef = searchParams.get('ref');
  const purchaseSource = searchParams.get('purchase_source'); // 'product'
  const redirect = searchParams.get('redirect'); // Get redirect URL
  
  const {
    authMode,
    setAuthMode,
    loading,
    setLoading,
    message,
    showMessage,
    signupForm,
    setSignupForm,
    inviterName,
  } = useAuthController({ 
    // Show role selection ONLY if NO parameters at all
    initialMode: (inviteRef || purchaseSource) ? 'signup' : 'role-selection'
  });
  
  const [activeAction, setActiveAction] = useState<'login' | 'google' | 'github' | null>(null);
  const [email, setEmail] = useState('');

  // Set role based on scenario
  useEffect(() => {
    if (purchaseSource === 'product') {
      // Product purchase: Force role to 'customer' and go directly to signup
      setSignupForm((prev: any) => ({ ...prev, role: 'customer' }));
      setAuthMode('signup');
    } else if (inviteRef) {
      // Member referral: Force role to 'member' and go directly to signup
      setSignupForm((prev: any) => ({ ...prev, role: 'member' }));
      setAuthMode('signup');
    }
    // If no parameters, authMode will be 'role-selection' from initialMode
  }, [inviteRef, purchaseSource, setSignupForm, setAuthMode]);

  const getSelectedRole = () => {
    if (purchaseSource === 'product') return 'customer';
    if (inviteRef) return 'member';
    return signupForm.role || 'customer';
  };

  const isProductPurchase = () => {
    return purchaseSource === 'product';
  };

  const isMemberReferral = () => {
    return !!inviteRef;
  };

  const isNormalSignup = () => {
    return !inviteRef && !purchaseSource;
  };

  // Function to handle switching to login WITH current parameters
  const handleSwitchToLogin = () => {
    const params = new URLSearchParams();
    
    // Preserve all current parameters
    if (inviteRef) params.append('ref', inviteRef);
    if (purchaseSource) params.append('purchase_source', purchaseSource);
    if (redirect) params.append('redirect', redirect);
    
    const loginUrl = `/auth/login${params.toString() ? `?${params.toString()}` : ''}`;
    router.push(loginUrl);
  };

  // Function to handle going back to role selection
  const handleBackToRoleSelection = () => {
    // Simply set authMode back to 'role-selection' for normal signups
    if (isNormalSignup()) {
      setAuthMode('role-selection');
    }
  };

  // Function to determine where to redirect after successful auth
  const getRedirectPath = () => {
    // If there's a redirect parameter, use it (for product purchases)
    if (redirect) {
      return decodeURIComponent(redirect);
    }
    // Otherwise go to dashboard
    return '/dashboard';
  };

// Inside handleSignup function in your signup page
const handleSignup = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);

  if (signupForm.password !== signupForm.confirmPassword) {
    showMessage('error', 'Passwords do not match');
    setLoading(false);
    return;
  }

  try {
    const { data, error } = await signUp({
      email: signupForm.email,
      password: signupForm.password,
      options: {
        data: {
          full_name: signupForm.fullName,
          phone: signupForm.phone,
          // Only include invite_ref for member referrals (not product purchases)
          invite_ref: isMemberReferral() ? inviteRef : null,
          role: getSelectedRole(),
          // Add source tracking
          signup_source: isProductPurchase() ? 'product_purchase' : 
                        isMemberReferral() ? 'member_referral' : 'direct',
        },
      },
    });

    if (error) throw error;

    // ALWAYS insert into user_tree for members
    if (data.user?.id) {
      // Prepare data for API call
      const userTreeData = {
        user_id: data.user.id,
        // For member referrals: use inviteRef as parent
        // For top-level members: no parent (null)
        // For customers: maybe don't insert into user_tree at all?
        parent_id: isMemberReferral() ? inviteRef : null
      };

      // Only insert into user_tree for members (not customers)
      if (getSelectedRole() === 'member') {
        const response = await fetch("/api/referral/add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(userTreeData),
        });

        const result = await response.json();
        
        if (!response.ok) {
          console.error("Failed to add to user tree:", result.error);
          // Don't throw error here - user is created, just tree insertion failed
        
        }
      }
    }

    setEmail(signupForm.email);
    showMessage('success', 'Verification code sent to your email!');
    setAuthMode('verification');
  } catch (error: any) {
    showMessage('error', error.message || 'Signup failed');
  } finally {
    setLoading(false);
  }
};

  const handleVerification = async (code: string) => {
    setLoading(true);
    try {
      const { error } = await verifyOtp({
        email,
        token: code,
        type: 'signup',
      });

      if (error) throw error;

      showMessage('success', 'Email verified successfully! Redirecting...');
      
      setTimeout(() => {
        router.push(getRedirectPath());
      }, 2000);
      
    } catch (error: any) {
      showMessage('error', error.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setLoading(true);
    try {
      showMessage('success', 'Verification code resent!');
    } catch (error: any) {
      showMessage('error', error.message || 'Failed to resend code');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleSelect = (role: 'customer' | 'member') => {
    setSignupForm((prev: any) => ({ ...prev, role }));
    setAuthMode('signup'); // Move to signup form after selecting role
  };

  const handleSocialLogin = async (provider: 'google' | 'github') => {
    setLoading(true);
    setActiveAction(provider);

    try {
      const selectedRole = getSelectedRole();
      
      const { error } = await signInWithOAuth(provider, selectedRole,  inviteRef || undefined);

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

  // Determine title based on scenario
  const getTitle = () => {
    if (isProductPurchase()) return "Create Customer Account";
    if (isMemberReferral()) return "Join as Member";
    if (authMode === 'role-selection') return "Choose Your Path";
    return `Join as ${getSelectedRole() === 'member' ? 'Member' : 'Customer'}`;
  };

  const getSubtitle = () => {
    if (isProductPurchase()) return "Complete your account to purchase the product";
    if (isMemberReferral()) return "Complete your member account details";
    if (authMode === 'role-selection') return "How do you want to use ProfitPulse?";
    return "Complete your account details";
  };

  if (authMode === 'verification') {
    return (
      <AuthLayout 
        title="Verify Your Email"
        subtitle={`Enter the 6-digit code sent to ${email}`}
        message={message}
      >
        <VerificationForm
          onVerify={handleVerification}
          onResend={handleResendCode}
          loading={loading}
          email={email}
        />
      </AuthLayout>
    );
  }

  // Show role selection ONLY for normal signups with NO parameters
  if (authMode === 'role-selection' && isNormalSignup()) {
    return (
      <AuthLayout 
        title="Choose Your Path" 
        subtitle="How do you want to use ProfitPulse?"
        message={message}
      >
        <RoleSelection
          onRoleSelect={handleRoleSelect}
          onBack={handleSwitchToLogin}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout 
      title={getTitle()}
      subtitle={getSubtitle()}
      message={message}
    >
      <SocialAuth
        onGoogleLogin={() => handleSocialLogin('google')}
        onGithubLogin={() => handleSocialLogin('github')}
        loading={loading}
        activeProvider={activeAction as 'google' | 'github'}
      />
      
      <SignupForm
        formData={signupForm}
        onChange={(field, value) => setSignupForm((prev: any) => ({ ...prev, [field]: value }))}
        onSubmit={handleSignup}
        loading={loading}
        // Only show inviter name for member referrals (not product purchases)
        inviterName={isMemberReferral() ? inviterName : undefined}
        selectedRole={getSelectedRole()}
        // Pass scenario flags to form
        isProductPurchase={isProductPurchase()}
        isMemberReferral={isMemberReferral()}
        isNormalSignup={isNormalSignup()}
        // Only allow going back for normal signups
        onBackToRoleSelection={handleBackToRoleSelection}
        onSwitchToLogin={handleSwitchToLogin}
        // Legacy prop for backward compatibility
        isInviteRef={!!inviteRef}
      />
    </AuthLayout>
  );
}