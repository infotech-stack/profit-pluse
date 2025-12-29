//app/driver/login/page.tsx

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  FiLock,
  FiEye,
  FiEyeOff,
  FiSmartphone,
  FiAlertCircle,
  FiCheck,
  FiArrowRight,
  FiTruck,
} from 'react-icons/fi';
import { RiMotorbikeFill } from 'react-icons/ri';

interface LoginFormData {
  phone: string;
  password: string;
}

export default function DriverLoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<LoginFormData>({
    phone: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('driver_token');
    const driver = localStorage.getItem('driver_data');
    if (token && driver) {
      const parsed = JSON.parse(driver);
      if (parsed.expires_at > Date.now()) {
        router.push('/driver/dashboard');
      } else {
        localStorage.clear();
      }
    }
  }, [router]);

  const handleChange =
    (field: keyof LoginFormData) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData(prev => ({ ...prev, [field]: e.target.value }));
      setError(null);
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.phone.trim()) return setError('Phone number is required');
    if (!formData.password.trim()) return setError('Password is required');

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/driver/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');

      const driverData = {
        ...data.driver,
        token: data.token,
        expires_at: Date.now() + 8 * 60 * 60 * 1000,
      };

      localStorage.setItem('driver_token', data.token);
      localStorage.setItem('driver_data', JSON.stringify(driverData));

      setSuccess(true);
      setTimeout(() => router.push('/driver/dashboard'), 1200);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 via-white to-amber-50/30 flex items-center justify-center p-4 md:p-6">
      <div className="w-full max-w-lg">
        {/* Decorative Background Elements */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
          <div className="absolute -top-40 -right-40 w-72 h-72 md:w-96 md:h-96 bg-emerald-100 rounded-full opacity-10 blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-72 h-72 md:w-96 md:h-96 bg-amber-100 rounded-full opacity-10 blur-3xl"></div>
        </div>

        {/* Main Card - Reduced height, increased width */}
        <div className="relative bg-white rounded-2xl md:rounded-3xl shadow-xl md:shadow-2xl overflow-hidden border border-gray-200">
          {/* Top Accent Strip */}
          <div className="h-1.5 md:h-2 bg-linear-to-r from-emerald-500 via-amber-500 to-emerald-500"></div>
          
          {/* Header Section with reduced padding */}
          <div className="px-8 md:px-10 pt-6 md:pt-8 pb-6 md:pb-8">
            {/* Logo/Brand - Adjusted spacing */}
            <div className="flex flex-col items-center mb-4 md:mb-6">
              <div className="w-16 h-16 md:w-12 md:h-12 lg:w-12 lg:h-12 rounded-xl bg-linear-to-br from-emerald-600 to-emerald-600 flex items-center justify-center mb-2 md:mb-3">
                <RiMotorbikeFill className="w-7 h-7 text-white" />
              </div>
              <h1 className="text-2xl md:text-3xl lg:text-3xl font-bold text-gray-800 mb-1">
                Driver Portal
              </h1>
              <p className="text-gray-600 text-sm md:text-base">
                Access your delivery dashboard
              </p>
            </div>

            {/* Status Messages - Reduced margin */}
            {error && (
              <div className="mb-3 md:mb-4 p-3 rounded-lg md:rounded-xl bg-red-50 border border-red-100 text-red-700 flex items-start gap-2 md:gap-3">
                <FiAlertCircle className="w-4 h-4 md:w-5 md:h-5 mt-0.5 shrink-0" />
                <div className="text-xs md:text-sm">{error}</div>
              </div>
            )}

            {success && (
              <div className="mb-3 md:mb-4 p-3 rounded-lg md:rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-start gap-2 md:gap-3">
                <FiCheck className="w-4 h-4 md:w-5 md:h-5 mt-0.5 shrink-0" />
                <div className="text-xs md:text-sm">Login successful. Redirecting...</div>
              </div>
            )}

            {/* Form - Reduced spacing */}
            <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
              {/* Phone Field */}
              <div>
                <label className="text-sm md:text-sm font-semibold text-gray-700 mb-1 md:mb-1.5 block">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2">
                    <FiSmartphone className="w-4 h-4 md:w-5 md:h-5 text-gray-500" />
                  </div>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange('phone')}
                    placeholder="Enter phone number"
                    className="w-full pl-10 md:pl-12 pr-3 md:pr-4 py-2.5 md:py-3 bg-white border border-gray-300 rounded-lg md:rounded-xl text-gray-800 placeholder:text-gray-400 text-sm md:text-base focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
                    disabled={loading || success}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="text-sm md:text-sm font-semibold text-gray-700 mb-1 md:mb-1.5 block">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2">
                    <FiLock className="w-4 h-4 md:w-5 md:h-5 text-gray-500" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleChange('password')}
                    placeholder="Enter password"
                    className="w-full pl-10 md:pl-12 pr-10 md:pr-12 py-2.5 md:py-3 bg-white border border-gray-300 rounded-lg md:rounded-xl text-gray-800 placeholder:text-gray-400 text-sm md:text-base focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
                    disabled={loading || success}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-amber-600 transition-colors"
                  >
                    {showPassword ? (
                      <FiEyeOff className="w-4 h-4 md:w-5 md:h-5" />
                    ) : (
                      <FiEye className="w-4 h-4 md:w-5 md:h-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="remember"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500/30 focus:ring-2"
                  />
                  <label
                    htmlFor="remember"
                    className="ml-2 text-sm text-gray-600"
                  >
                    Remember me
                  </label>
                </div>
                <button
                  type="button"
                  className="text-sm font-medium text-amber-600 hover:text-amber-700 transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || success}
                className="w-full relative overflow-hidden rounded-lg md:rounded-xl bg-linear-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 py-2.5 md:py-3 font-semibold text-white transition-all duration-300 shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed group mt-2"
              >
                <div className="relative flex items-center justify-center gap-2">
                  <span className="text-sm md:text-base">
                    {loading ? 'Signing in...' : 'Sign In'}
                  </span>
                  <FiArrowRight className="w-4 h-4 md:w-5 md:h-5 group-hover:translate-x-1 transition-transform" />
                </div>
                <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
              </button>
            </form>

            {/* Footer Note - Reduced margin */}
            <div className="mt-4 md:mt-5 pt-3 md:pt-4 border-t border-gray-200">
              <div className="text-center">
                <p className="text-xs text-gray-500">
                  © {new Date().getFullYear()} ProfitPulse Driver Portal
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Secure access • 24/7 Support
                </p>
              </div>
            </div>
          </div>

          {/* Decorative Bottom Corners - Adjusted size */}
          <div className="absolute bottom-0 right-0 w-12 h-12 md:w-20 md:h-20 bg-linear-to-tl from-amber-50 to-transparent opacity-30"></div>
          <div className="absolute top-0 left-0 w-12 h-12 md:w-20 md:h-20 bg-linear-to-br from-emerald-50 to-transparent opacity-30"></div>
        </div>

        {/* Subtle Indicator - Reduced margin */}
        <div className="mt-3 md:mt-4 flex justify-center gap-2 md:gap-3">
          <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-emerald-400"></div>
          <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-amber-400"></div>
          <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-emerald-400"></div>
        </div>
      </div>
    </div>
  );
}