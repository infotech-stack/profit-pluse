'use client';

import { SignupFormData } from '@/app/auth/types';
import { FiUser, FiMail, FiPhone, FiLock } from 'react-icons/fi';
import { InputField } from '../ui/input-field';
import { Button } from '../ui/button';

interface SignupFormProps {
  formData: SignupFormData;
  isProductPurchase?: boolean;
  isMemberReferral?: boolean | any;
  isNormalSignup?: boolean;
  onChange: (field: keyof SignupFormData, value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  loading: boolean;
  inviterName?: string | null | undefined;
  selectedRole: 'customer' | 'member';
  onBackToRoleSelection: () => void;
  onSwitchToLogin: () => void;
  isInviteRef?: boolean |any;
}

export function SignupForm({
  formData,
  isProductPurchase = false,
  isMemberReferral = false,
  isNormalSignup = false,
  onChange,
  onSubmit,
  loading,
  inviterName,
  selectedRole,
  onBackToRoleSelection,
  onSwitchToLogin,
  isInviteRef = false,
}: SignupFormProps) {
  
  const getRoleDisplay = () => {
    if (isProductPurchase) return "Customer (Product Purchase)";
    if (isMemberReferral) return "Member (Invited)";
    if (isInviteRef) return "Member"; // Legacy fallback
    return selectedRole === 'member' ? 'Member' : 'Customer';
  };

  const getRoleSubtitle = () => {
    if (isProductPurchase) return "You're creating an account to purchase a product";
    if (isMemberReferral) return "You've been invited to join as a member";
    return "";
  };

  const getRoleTitle = () => {
    if (isProductPurchase) return "Account Type";
    if (isMemberReferral) return "Joining as";
    return "Selected Role";
  };

  const getButtonText = () => {
    if (isProductPurchase) return "Create Account & Continue Purchase";
    if (isMemberReferral) return "Join as Member";
    if (isInviteRef) return "Create Member Account";
    return `Create ${selectedRole === 'member' ? 'Member' : 'Customer'} Account`;
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Role Display - Single unified display */}
      <div className="bg-linear-to-r from-emerald-50 to-blue-50 rounded-xl p-4 border border-slate-100 shadow-sm mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <div className="text-xs text-slate-500 font-medium">
                {getRoleTitle()}
              </div>
              <div className="font-bold text-slate-800 capitalize text-lg">
                {getRoleDisplay()}
              </div>
              {getRoleSubtitle() && (
                <div className="text-xs text-slate-500 mt-1">
                  {getRoleSubtitle()}
                </div>
              )}
            </div>
          </div>
          
          {/* Show change button only for normal signups (not invite refs, not product purchases, not member referrals) */}
          {isNormalSignup && !isInviteRef && (
            <button
              type="button"
              onClick={onBackToRoleSelection}
              className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold px-3 py-1 rounded-full border border-emerald-200 hover:border-emerald-300 transition-all duration-200"
            >
              Change
            </button>
          )}
        </div>
      </div>

      {/* Two-column layout for name and email */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-2">
        <InputField
          icon={<FiUser className="text-lg text-slate-400" />}
          type="text"
          placeholder="Full Name"
          value={formData.fullName}
          onChange={(value) => onChange('fullName', value)}
          required
          autoFocus
        />
          <InputField
          icon={<FiPhone className="text-lg text-slate-400" />}
          type="tel"
          placeholder="Phone Number"
          value={formData.phone}
          onChange={(value) => onChange('phone', value)}
          required
        />
      
      </div>

      {/* Phone field */}
      <div className="grid grid-cols-1 gap-4 pb-2">
          <InputField
          icon={<FiMail className="text-lg text-slate-400" />}
          type="email"
          placeholder="Email address"
          value={formData.email}
          onChange={(value) => onChange('email', value)}
          required
        />
      </div>

      {/* Password fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-2">
        <InputField
          icon={<FiLock className="text-lg text-slate-400" />}
          type="password"
          placeholder="Create Password"
          value={formData.password}
          onChange={(value) => onChange('password', value)}
          required
        />

        <InputField
          icon={<FiLock className="text-lg text-slate-400" />}
          type="password"
          placeholder="Confirm Password"
          value={formData.confirmPassword}
          onChange={(value) => onChange('confirmPassword', value)}
          required
        />
      </div>

{/* Only show inviter info for member referrals (not product purchases) */}
{isMemberReferral && !isProductPurchase && inviterName && inviterName !== null && (
  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
        <FiUser className="text-white text-sm" />
      </div>
      <div>
        <div className="text-sm font-medium text-blue-900">You've been invited!</div>
        <div className="text-xs text-blue-700">Joined by <strong>{inviterName}</strong></div>
      </div>
    </div>
  </div>
)}

      {/* Terms and conditions */}
      <div className="flex items-start gap-3 text-sm text-slate-600">
        <input 
          type="checkbox" 
          className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 transition duration-300" 
          required 
        />
        <span>
          I agree to the{' '}
          <button type="button" className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors duration-300">
            Terms of Service
          </button>{' '}
          and{' '}
          <button type="button" className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors duration-300">
            Privacy Policy
          </button>
        </span>
      </div>

      {/* Submit button */}
      <Button type="submit" loading={loading}>
        {getButtonText()}
      </Button>

      {/* Login link */}
      <div className="text-center mt-3">
        <p className="text-slate-600">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-emerald-600 hover:text-emerald-700 font-semibold transition-colors duration-300 hover:underline"
          >
            Sign In
          </button>
        </p>
      </div>
    </form>
  );
}