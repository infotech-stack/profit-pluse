'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { FiEye, FiEyeOff, FiAlertTriangle } from 'react-icons/fi';

interface InputFieldProps {
  icon?: React.ReactNode;
  type?: 'text' | 'email' | 'password' | 'tel' | 'number';
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  onKeyPress?: (e: KeyboardEvent<HTMLInputElement>) => void;
  error?: string; // Add this prop
}

export function InputField({
  icon,
  type = 'text',
  placeholder,
  value,
  onChange,
  required = false,
  disabled = false,
  autoFocus = false,
  onFocus,
  onBlur,
  onKeyPress,
  error, // Add this
  className = '', // Add default value
}: InputFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  const handleContainerClick = () => {
    inputRef.current?.focus();
  };

  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;
  
  // Determine border color based on state
  const getBorderClass = () => {
    if (error) return 'border-red-500 ring-2 ring-red-200';
    if (isFocused) return 'border-emerald-500 ring-2 ring-emerald-200';
    return 'border-slate-300 hover:border-slate-400';
  };

  const handleInputFocus = () => {
    setIsFocused(true);
    if (onFocus) onFocus();
  };

  const handleInputBlur = () => {
    setIsFocused(false);
    if (onBlur) onBlur();
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (onKeyPress) onKeyPress(e);
  };

  return (
    <div className="w-full">
      <div
        onClick={handleContainerClick}
        className={`relative group cursor-text bg-white border rounded-xl transition-all duration-300 ${getBorderClass()} ${className}`}
      >
        {icon && (
          <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors duration-300 ${
            error ? 'text-red-500' : isFocused ? 'text-emerald-500' : 'text-slate-400'
          }`}>
            {icon}
          </div>
        )}
        
        <input
          ref={inputRef}
          type={inputType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          onKeyPress={handleKeyPress}
          required={required}
          disabled={disabled}
          autoFocus={autoFocus}
          className={`w-full bg-transparent border-none outline-none text-slate-700 placeholder-slate-400 disabled:opacity-50 disabled:cursor-not-allowed ${
            icon ? 'pl-10 pr-4' : 'px-4'
          } ${isPassword ? 'pr-12' : ''} ${error ? 'pr-10' : ''} py-3`}
          placeholder={placeholder}
        />

        {error && !isPassword && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <FiAlertTriangle className="text-red-500 text-lg" />
          </div>
        )}

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors duration-300"
          >
            {showPassword ? <FiEyeOff className="text-lg" /> : <FiEye className="text-lg" />}
          </button>
        )}

        {error && isPassword && (
          <div className="absolute inset-y-0 right-10 pr-3 flex items-center pointer-events-none">
            <FiAlertTriangle className="text-red-500 text-lg" />
          </div>
        )}
      </div>
      
      {error && (
        <p className="mt-1 text-xs text-red-600 font-medium flex items-center gap-1">
          <FiAlertTriangle className="text-xs" /> {error}
        </p>
      )}
    </div>
  );
}