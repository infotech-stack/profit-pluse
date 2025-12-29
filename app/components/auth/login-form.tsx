'use client';

import { FiMail, FiLock } from 'react-icons/fi';
import { LoginFormData } from '@/app/auth/types';
import { InputField } from '../ui/input-field';
import { Button } from '../ui/button';



interface LoginFormProps {
  formData: LoginFormData;
  onChange: (field: keyof LoginFormData, value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  loading: boolean;
  onSwitchToSignup: () => void;
}

export function LoginForm({
  formData,
  onChange,
  onSubmit,
  loading,
  onSwitchToSignup,
}: LoginFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <InputField
        icon={<FiMail className="text-lg" />}
        type="email"
        placeholder="Email address"
        value={formData.email}
        onChange={(value) => onChange('email', value)}
        required
        autoFocus
      />

      <InputField
        icon={<FiLock className="text-lg" />}
        type="password"
        placeholder="Password"
        value={formData.password}
        onChange={(value) => onChange('password', value)}
        required
      />

      <div className="flex items-center justify-between text-sm">
        <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
          <input 
            type="checkbox" 
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 transition duration-300" 
          />
          Remember me
        </label>
        <button 
          type="button"
          className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors duration-300"
        >
          Forgot password?
        </button>
      </div>

      <Button type="submit" loading={loading}>
        Sign In
      </Button>

      <div className="text-center mt-2">
        <p className="text-slate-600">
          Don't have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToSignup}
            className="text-emerald-600 hover:text-emerald-700 font-semibold transition-colors duration-300 hover:underline"
          >
            Sign Up
          </button>
        </p>
      </div>
    </form>
  );
}