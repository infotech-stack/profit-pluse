// app/components/auth/role-selection.tsx - Corrected
'use client';

import { FaUser, FaArrowLeft, FaCheck, FaCrown } from 'react-icons/fa';

interface RoleSelectionProps {
  onRoleSelect: (role: 'customer' | 'member') => void;
  onBack: () => void;
  showRoleSelection?: boolean; // Optional prop to control visibility
}

export function RoleSelection({ onRoleSelect, onBack, showRoleSelection = true }: RoleSelectionProps) {
  // If showRoleSelection is false, don't render anything
  if (!showRoleSelection) {
    return null;
  }

  return (
    <div>
      <div className="mx-auto">
        {/* Role Cards */}
        <div className="space-y-6 mb-8">
          {/* Customer Card */}
          <div 
            onClick={() => onRoleSelect('customer')}
            className="bg-white rounded-3xl p-6 shadow-lg border-2 border-emerald-200 cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-xl active:scale-95"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <FaUser className="text-emerald-600 text-xl" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-800">Customer</h3>
                  <p className="text-emerald-600 text-sm font-medium">Shop & Save</p>
                </div>
              </div>
              <div className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-sm font-semibold">
                FREE
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-slate-600">
                <FaCheck className="text-emerald-500 shrink-0" />
                <span className="text-sm">Member pricing</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <FaCheck className="text-emerald-500 shrink-0" />
                <span className="text-sm">No investment</span>
              </div>
            </div>
          </div>

          {/* Member Card */}
          <div 
            onClick={() => onRoleSelect('member')}
            className="bg-linear-to-br from-amber-500 to-amber-600 rounded-3xl p-6 shadow-lg cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-xl active:scale-95"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-amber-400 rounded-xl flex items-center justify-center">
                  <FaCrown className="text-white text-xl" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-white">Member</h3>
                  <p className="text-amber-100 text-sm font-medium">Build & Earn</p>
                </div>
              </div>
              <div className="bg-white text-amber-600 px-3 py-1 rounded-full text-sm font-semibold">
                PREMIUM
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-white">
                <FaCheck className="text-amber-200 shrink-0" />
                <span className="text-sm">Earn commissions</span>
              </div>
              <div className="flex items-center gap-2 text-white">
                <FaCheck className="text-amber-200 shrink-0" />
                <span className="text-sm">Build your team</span>
              </div>
              <div className="flex items-center gap-2 text-white">
                <FaCheck className="text-amber-200 shrink-0" />
                <span className="text-sm">Business tools</span>
              </div>
            </div>
          </div>
        </div>

        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center justify-center gap-3 w-full py-3 border border-gray-300 rounded-xl text-slate-600 hover:text-slate-800 transition-all duration-300 hover:shadow-md active:shadow-inner"
        >
          <FaArrowLeft className="text-slate-400" />
          <span className="font-medium">Back to Sign In</span>
        </button>
      </div>
    </div>
  );
}