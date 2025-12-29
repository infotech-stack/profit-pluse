// components/auth/auth-layout.tsx - FIXED
'use client';

import { ReactNode } from 'react';
import Image from 'next/image';
import logo from '@/app/favicon.ico';
import { Message } from '@/app/auth/types';
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle } from 'react-icons/fa';
import { FiArrowLeft } from 'react-icons/fi';

interface AuthLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  message?: Message | null;
  showLogo?: boolean;
  showBackButton?: boolean;
  onBack?: () => void;
}

export function AuthLayout({
  children,
  title,
  subtitle,
  message,
  showLogo = true,
  showBackButton = false,
  onBack
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-xl">
        {message && <MessageAlert message={message} />}

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          {/* Back button at top */}
          {showBackButton && onBack && (
            <button
              onClick={onBack}
              className="absolute top-4 left-4 flex items-center gap-2 text-slate-600 hover:text-slate-800 transition-colors p-2 rounded-lg hover:bg-slate-100"
            >
              <FiArrowLeft className="w-5 h-5" />
              <span className="font-medium text-sm">Back</span>
            </button>
          )}

          {/* NEW refined premium header */}
          <div className="p-8 text-center">
            {showLogo && (
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-white shadow-sm shadow-amber-200 border border-amber-50">
                    <Image src={logo} alt="Logo" className="w-10 h-10" />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-800">ProfitPulse</h1>
                </div>

                {title && (
                  <h2 className="text-xl font-semibold text-slate-800 mt-5">
                    {title}
                  </h2>
                )}

                {subtitle && (
                  <p className="text-slate-500 text-sm mt-1">{subtitle}</p>
                )}

                <div className="w-16 h-[3px] bg-linear-to-r from-emerald-500 to-amber-400 rounded-full mt-4" />
              </div>
            )}
          </div>

          <div className="px-8 pb-8">
            {children}
          </div>

          <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 text-center">
            <p className="text-xs text-slate-600">
              By continuing, you agree to our{' '}
              <button className="text-emerald-600 font-medium hover:text-emerald-700">
                Terms
              </button>{' '}
              and{' '}
              <button className="text-emerald-600 font-medium hover:text-emerald-700">
                Privacy Policy
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function MessageAlert({ message }: { message: Message }) {
  const Icon = message.type === 'success' 
    ? FaCheckCircle 
    : message.type === 'error' 
    ? FaExclamationCircle 
    : FaInfoCircle;

  return (
    <div
      className={`mb-4 p-4 rounded-xl border-l-4 shadow-sm transition-all duration-300 animate-in slide-in-from-top-5 ${
        message.type === 'success'
          ? 'bg-linear-to-r from-emerald-50 to-emerald-25 border-l-emerald-500 text-emerald-800 shadow-emerald-100'
          : 'bg-linear-to-r from-red-50 to-red-25 border-l-red-500 text-red-800 shadow-red-100'
      }`}
    >
      <div className="flex items-center gap-3">
        <Icon className={`text-lg shrink-0 ${
          message.type === 'success' ? 'text-emerald-500' : 'text-red-500'
        }`} />
        <div className="flex-1">
          <span className="text-sm font-semibold leading-tight">
            {message.text}
          </span>
        </div>
      </div>
    </div>
  );
}