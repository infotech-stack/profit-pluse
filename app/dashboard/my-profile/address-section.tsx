// app/components/profile/address-section.tsx
'use client';

import { FiEdit, FiSave, } from 'react-icons/fi';
import AddressForm from '@/app/components/address-form';
import { useState, useEffect } from 'react';

interface AddressSectionProps {
  addressData: any;
  validationState?: 'error' | 'success' | 'default';
  errorMessage?: string;
  onBlur?: () => void;
  loadingAddress: boolean;
  addressEditing: boolean;
  saving: boolean;
  onAddressSave: (addressData: any) => void;
  onEditToggle: () => void;
  onAddressCancel?: () => void;
}

// app/components/profile/address-section.tsx
// Update the component to track actual changes:

export default function AddressSection({
  addressData,
  validationState = 'default',
  errorMessage,
  onBlur,
  loadingAddress,
  addressEditing,
  saving,
  onAddressSave,
  onEditToggle,
  onAddressCancel
}: AddressSectionProps) {
  const [hasChanges, setHasChanges] = useState(false);

  // Reset hasChanges when editing mode changes
  useEffect(() => {
    if (!addressEditing) {
      setHasChanges(false);
    }
  }, [addressEditing]);

  const handleFormChange = () => {
    // This will be called from AddressForm when there's an actual change
    setHasChanges(true);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Address Information</h2>
            <p className="text-sm text-slate-600 mt-1">Your delivery address details</p>
          </div>
          
          {/* Action Buttons - Same style as ProfileInfo */}
          <div className="flex items-center gap-3">
            {addressEditing ? (
              <>
                <button
                  onClick={onAddressCancel || onEditToggle}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 bg-white text-slate-700 hover:bg-slate-50 border border-slate-300 hover:border-slate-400"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    // We'll handle save through the form submission
                    const form = document.querySelector('form');
                    if (form) form.requestSubmit();
                  }}
                  disabled={!hasChanges || saving}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
                    hasChanges && !saving
                      ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm' 
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FiSave className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                onClick={onEditToggle}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 bg-white text-slate-700 hover:bg-slate-50 border border-slate-300 hover:border-slate-400 flex items-center gap-2 shadow-sm"
              >
                <FiEdit className="w-4 h-4" />
                Edit Address
              </button>
            )}
          </div>
        </div>
      </div>
      
      <div className="p-6">
        {loadingAddress ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
            <span className="ml-3 text-slate-600">Loading address...</span>
          </div>
        ) : (
          <AddressForm
            onSubmit={onAddressSave}
            loading={saving}
            initialData={addressData}
            profileMode={true}
            editing={addressEditing}
            onEditToggle={onEditToggle}
            hasChanges={hasChanges}
            onFormChange={handleFormChange}
          />
        )}
      </div>
    </div>
  );
}