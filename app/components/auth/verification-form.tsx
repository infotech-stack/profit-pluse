'use client';

import { useState, useRef, useEffect } from 'react';
import { FiMail, FiRefreshCw } from 'react-icons/fi';
import { Button } from '../ui/button';

interface VerificationFormProps {
  onVerify: (code: string) => void;
  onResend: () => void;
  loading: boolean;
  email: string;
}

export function VerificationForm({ onVerify, onResend, loading, email }: VerificationFormProps) {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (value: string, index: number) => {
    if (!/^\d?$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits are entered
    if (newCode.every(digit => digit !== '') && index === 5) {
      handleSubmit(newCode.join(''));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text');
    const digits = pastedData.replace(/\D/g, '').split('').slice(0, 6);
    
    if (digits.length === 6) {
      const newCode = [...code];
      digits.forEach((digit, index) => {
        newCode[index] = digit;
      });
      setCode(newCode);
      inputRefs.current[5]?.focus();
      handleSubmit(newCode.join(''));
    }
  };

  const handleSubmit = (verificationCode?: string) => {
    const finalCode = verificationCode || code.join('');
    if (finalCode.length === 6) {
      onVerify(finalCode);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <form onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }} className="space-y-6">
        {/* Email Display */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
              <FiMail className="text-emerald-600 text-lg" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium text-slate-700">Verification sent to</div>
              <div className="text-slate-900 font-semibold truncate">{email}</div>
            </div>
          </div>
        </div>

        {/* Code Inputs */}
        <div className="space-y-4">
          <label className="block text-sm font-medium text-slate-700 text-center">
            Enter 6-digit verification code
          </label>
          
          <div className="flex justify-center gap-2">
            {code.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(e.target.value, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                onPaste={index === 0 ? handlePaste : undefined}
                disabled={loading}
                className="w-12 h-12 text-center text-lg font-semibold bg-white border-2 border-slate-300 rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              />
            ))}
          </div>
        </div>

        {/* Verify Button */}
        <Button
          type="submit"
          loading={loading}
          disabled={code.some(digit => digit === '')}
          className="w-full py-3 text-base font-semibold rounded-xl shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all duration-300 bg-linear-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
        >
          Verify Email
        </Button>

        {/* Resend Code */}
        <div className="text-center">
          <button
            type="button"
            onClick={onResend}
            disabled={loading}
            className="inline-flex items-center gap-2 text-slate-600 hover:text-emerald-600 font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FiRefreshCw className="text-lg" />
            Resend verification code
          </button>
        </div>

        {/* Help Text */}
        <div className="text-center text-sm text-slate-500">
          <p>Check your spam folder if you don't see the email</p>
        </div>
      </form>
    </div>
  );
}