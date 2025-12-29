// app/components/address-form.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { FiMapPin, FiNavigation, FiGlobe, FiCheck, FiArrowRight, FiStar, FiEdit, FiAlertCircle } from 'react-icons/fi';
import { InputField } from './ui/input-field';
import { Button } from './ui/button';

interface AddressFormProps {
  onSubmit: (address: AddressData) => void;
  loading?: boolean;
  initialData?: Partial<AddressData>;
  profileMode?: boolean;
  editing?: boolean;
  onEditToggle?: () => void;
  hasChanges?: boolean;
  onFormChange?: () => void;
}

export interface AddressData {
   id?: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

export default function AddressForm({ 
  onSubmit, 
  loading = false, 
  initialData, 
  profileMode = false,
  editing = false,
  onEditToggle,
  hasChanges = false,
  onFormChange
}: AddressFormProps) {
const [formData, setFormData] = useState<AddressData>({
  address_line1: initialData?.address_line1 || '',
  address_line2: initialData?.address_line2 || '',
  city: initialData?.city || '',
  state: initialData?.state || '',
  postal_code: initialData?.postal_code || '',
  country: initialData?.country || 'India',
  is_default: initialData?.is_default || false,
});

  const [initialFormData, setInitialFormData] = useState<AddressData | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);

  // Initialize initial data when component mounts
// Update the useEffect to include id:
useEffect(() => {
  const initial = {
    id: initialData?.id, // Add this line
    address_line1: initialData?.address_line1 || '',
    address_line2: initialData?.address_line2 || '',
    city: initialData?.city || '',
    state: initialData?.state || '',
    postal_code: initialData?.postal_code || '',
    country: initialData?.country || 'India',
    is_default: initialData?.is_default || false,
  };
  setFormData(initial);
  setInitialFormData(initial);
}, [initialData]);

// In app/components/address-form.tsx
// Update the handleSubmit function:

// In app/components/address-form.tsx
const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault();
  
  // Validate all fields before submitting
  if (validateForm() && isFormComplete()) {
    // Create the data to submit
    const dataToSubmit: AddressData = {
      ...formData,
    };
    
    // Add the ID from initialData if it exists
    if (initialData?.id) {
      dataToSubmit.id = initialData.id as string;
    }
    
    onSubmit(dataToSubmit);
  }
};

// app/components/address-form.tsx
// Replace the handleChange function with this improved version:

const handleChange = (field: keyof AddressData, value: string | boolean) => {
  const oldValue = formData[field];
  
  // Only update if value actually changed
  if (oldValue !== value) {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Check if this change makes the form different from initial state
    const isActuallyChanged = initialFormData ? 
      value !== initialFormData[field as keyof AddressData] : 
      true;
    
    if (onFormChange && isActuallyChanged) {
      onFormChange();
    }
    
    // Clear error for this field when user starts typing
    if (fieldErrors[field]) {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  }
};

  // Validate a single field
  const validateField = (field: keyof AddressData, value: string): string | null => {
    const requiredFields: (keyof AddressData)[] = ['address_line1', 'city', 'state', 'postal_code', 'country'];
    
    if (requiredFields.includes(field)) {
      if (typeof value === 'string' && value.trim() === '') {
        return `${field.replace('_', ' ')} is required`;
      }
    }
    return null;
  };

  // Validate all fields
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    let isValid = true;

    const requiredFields: (keyof AddressData)[] = ['address_line1', 'city', 'state', 'postal_code', 'country'];
    
    requiredFields.forEach(field => {
      const value = formData[field];
      if (typeof value === 'string' && value.trim() === '') {
        const fieldName = field.replace('_', ' ');
        errors[field] = `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
        isValid = false;
      }
    });

    setFieldErrors(errors);
    return isValid;
  };

  // Check if form has changes compared to initial data
// In app/components/address-form.tsx
// app/components/address-form.tsx
// Replace hasFormChanges with this improved version:
const hasFormChanges = () => {
  if (!initialFormData) return false;
  
  // Compare each field
  const fields: (keyof AddressData)[] = [
    'address_line1',
    'address_line2',
    'city',
    'state',
    'postal_code',
    'country',
    'is_default',
    'id'
  ];
  
  return fields.some(field => {
    const currentValue = formData[field];
    const initialValue = initialFormData[field];
    
    // Handle string comparison (trim for strings)
    if (typeof currentValue === 'string' && typeof initialValue === 'string') {
      return currentValue.trim() !== initialValue.trim();
    }
    
    // Handle boolean comparison
    if (typeof currentValue === 'boolean' && typeof initialValue === 'boolean') {
      return currentValue !== initialValue;
    }
    
    // Handle id (could be string or undefined)
    return currentValue !== initialValue;
  });
};

// app/components/address-form.tsx
// Add this function:
const hasActualChanges = (): boolean => {
  if (!initialFormData) return false;
  
  // Check all required fields are filled AND there are actual changes
  return isFormComplete() && hasFormChanges();
};

  // Check if any required field is empty
  const hasEmptyRequiredFields = (): boolean => {
    const requiredFields: (keyof AddressData)[] = ['address_line1', 'city', 'state', 'postal_code', 'country'];
    
    return requiredFields.some(field => {
      const value = formData[field];
      return typeof value === 'string' && value.trim() === '';
    });
  };

  // Check if all required fields are filled
  const isFormComplete = (): boolean => {
    return formData.address_line1.trim() !== '' && 
           formData.city.trim() !== '' && 
           formData.state.trim() !== '' && 
           formData.postal_code.trim() !== '' && 
           formData.country.trim() !== '';
  };

  // Check if save button should be enabled
// app/components/address-form.tsx
// Replace isSaveEnabled with this improved version:
const isSaveEnabled = (): boolean => {
  if (!profileMode) {
    // For checkout mode: enable only if ALL required fields are filled
    return isFormComplete();
  } else if (profileMode && editing) {
    // For profile edit mode: enable if ALL required fields are filled AND form has ACTUAL changes
    return hasActualChanges();
  }
  return false;
};

  // Format address for display when in profile view mode
  const formatAddress = () => {
    const parts = [
      formData.address_line1,
      formData.address_line2,
      `${formData.city}, ${formData.state} ${formData.postal_code}`,
      formData.country
    ].filter(Boolean);
    
    return parts.join(', ');
  };

  // Check if form has any data
// In app/components/address-form.tsx
const hasData = () => {
  return formData.address_line1 || 
         formData.address_line2 || 
         formData.city || 
         formData.state || 
         formData.postal_code || 
         formData.country ||
         formData.id; // Add this line
};

  // ========== PROFILE MODE - VIEW MODE ==========
  if (profileMode && !editing) {
    return (
      <div className="space-y-6">
        {/* Address displayed in form-like layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Address Line 1 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Address Line 1
            </label>
            <div className="px-4 py-3 bg-slate-50 rounded-xl border border-transparent">
              <p className="text-slate-900">
                {formData.address_line1 || 'Not set'}
              </p>
            </div>
          </div>

          {/* Address Line 2 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Address Line 2
            </label>
            <div className="px-4 py-3 bg-slate-50 rounded-xl border border-transparent">
              <p className="text-slate-900">
                {formData.address_line2 || 'Not set'}
              </p>
            </div>
          </div>

          {/* City */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              City
            </label>
            <div className="px-4 py-3 bg-slate-50 rounded-xl border border-transparent">
              <p className="text-slate-900">
                {formData.city || 'Not set'}
              </p>
            </div>
          </div>

          {/* State */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              State
            </label>
            <div className="px-4 py-3 bg-slate-50 rounded-xl border border-transparent">
              <p className="text-slate-900">
                {formData.state || 'Not set'}
              </p>
            </div>
          </div>

          {/* PIN Code */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              PIN Code
            </label>
            <div className="px-4 py-3 bg-slate-50 rounded-xl border border-transparent">
              <p className="text-slate-900">
                {formData.postal_code || 'Not set'}
              </p>
            </div>
          </div>

          {/* Country */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Country
            </label>
            <div className="px-4 py-3 bg-slate-50 rounded-xl border border-transparent">
              <p className="text-slate-900">
                {formData.country || 'Not set'}
              </p>
            </div>
          </div>
        </div>

        {/* Default Address Badge */}
        {formData.is_default && (
          <div className="mt-4 inline-flex items-center px-3 py-1.5 bg-amber-50 text-amber-700 rounded-full text-xs font-medium border border-amber-200">
            <FiStar className="w-3 h-3 mr-1.5" />
            Default Address
          </div>
        )}

        {/* Empty State */}
        {!hasData() && (
          <div className="text-center py-8 border-t border-slate-200">
            <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
              <FiMapPin className="w-8 h-8 text-amber-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Address Saved</h4>
            <p className="text-gray-600">Click "Edit Address" to add your delivery address</p>
          </div>
        )}
      </div>
    );
  }

  // ========== CHECKOUT MODE OR PROFILE EDIT MODE ==========
  return (
    <div className="space-y-8">
      {!profileMode && (
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-gray-900">Shipping Address</h3>
          <p className="text-sm text-gray-500">Where should we deliver?</p>
        </div>
      )}

      <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Address Line 1 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Address Line 1 *
            </label>
            <div className="relative">
              <InputField
                icon={<FiNavigation />}
                type="text"
                placeholder="Street Address, Building, Floor, etc."
                value={formData.address_line1}
                onChange={(value: string | boolean) => handleChange('address_line1', value)}
                required
                disabled={loading}
              />
              {fieldErrors.address_line1 && (
                <div className="mt-1 flex items-center gap-1 text-red-600 text-sm">
                  <FiAlertCircle className="w-4 h-4" />
                  <span>{fieldErrors.address_line1}</span>
                </div>
              )}
            </div>
          </div>

          {/* Address Line 2 */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Address Line 2
            </label>
            <InputField
              icon={<FiMapPin />}
              type="text"
              placeholder="Apartment, Suite, Unit, etc. (Optional)"
              value={formData.address_line2}
              onChange={(value: string | boolean) => handleChange('address_line2', value)}
              disabled={loading}
            />
          </div>

          {/* City */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              City *
            </label>
            <div className="relative">
              <InputField
                type="text"
                placeholder="Enter city"
                value={formData.city}
                onChange={(value) => handleChange('city', value)}
                required
                disabled={loading}
              />
              {fieldErrors.city && (
                <div className="mt-1 flex items-center gap-1 text-red-600 text-sm">
                  <FiAlertCircle className="w-4 h-4" />
                  <span>{fieldErrors.city}</span>
                </div>
              )}
            </div>
          </div>

          {/* State */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              State *
            </label>
            <div className="relative">
              <InputField
                type="text"
                placeholder="Enter state"
                value={formData.state}
                onChange={(value) => handleChange('state', value)}
                required
                disabled={loading}
              />
              {fieldErrors.state && (
                <div className="mt-1 flex items-center gap-1 text-red-600 text-sm">
                  <FiAlertCircle className="w-4 h-4" />
                  <span>{fieldErrors.state}</span>
                </div>
              )}
            </div>
          </div>

          {/* PIN Code */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              PIN Code *
            </label>
            <div className="relative">
              <InputField
                type="text"
                placeholder="Enter PIN"
                value={formData.postal_code}
                onChange={(value) => handleChange('postal_code', value)}
                required
                disabled={loading}
              />
              {fieldErrors.postal_code && (
                <div className="mt-1 flex items-center gap-1 text-red-600 text-sm">
                  <FiAlertCircle className="w-4 h-4" />
                  <span>{fieldErrors.postal_code}</span>
                </div>
              )}
            </div>
          </div>

          {/* Country */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Country *
            </label>
            <div className="relative">
              <InputField
                icon={<FiGlobe />}
                type="text"
                placeholder="Enter country"
                value={formData.country}
                onChange={(value: string | boolean) => handleChange('country', value)}
                required
                disabled={loading}
              />
              {fieldErrors.country && (
                <div className="mt-1 flex items-center gap-1 text-red-600 text-sm">
                  <FiAlertCircle className="w-4 h-4" />
                  <span>{fieldErrors.country}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Validation Summary */}
        {hasEmptyRequiredFields() && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
            <div className="flex items-center gap-2 text-red-700">
              <FiAlertCircle className="w-5 h-5" />
              <p className="text-sm font-medium">
                Please fill in all required fields (marked with *)
              </p>
            </div>
          </div>
        )}

        {/* Default Address Toggle */}
        {(!profileMode) && (
          <div className={`flex items-center justify-between p-6 rounded-xl border transition-all duration-300 ${
            formData.is_default 
              ? 'bg-linear-to-r from-amber-50 to-amber-100 border-amber-300 shadow-sm' 
              : 'bg-linear-to-r from-gray-50 to-gray-100/50 border-gray-200'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                formData.is_default 
                  ? 'bg-linear-to-br from-amber-500 to-amber-600 text-white shadow-sm' 
                  : 'bg-linear-to-br from-gray-200 to-gray-300 text-gray-500'
              }`}>
                <FiStar className={`w-5 h-5 ${formData.is_default ? 'text-white' : 'text-gray-400'}`} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="is_default" className={`text-base font-semibold cursor-pointer flex items-center gap-2 ${
                  formData.is_default ? 'text-amber-700' : 'text-gray-900'
                }`}>
                  Set as default address
                  {formData.is_default && (
                    <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full font-medium">
                      Active
                    </span>
                  )}
                </label>
                <p className={`text-sm ${formData.is_default ? 'text-amber-600' : 'text-gray-600'}`}>
                  Save this address for future orders
                </p>
              </div>
            </div>
            
            <div className="relative inline-block w-14 h-7">
              <input
                type="checkbox"
                id="is_default"
                checked={formData.is_default}
                onChange={(e) => handleChange('is_default', e.target.checked)}
                disabled={loading}
                className="opacity-0 w-0 h-0 peer"
              />
              <label 
                htmlFor="is_default"
                className={`absolute cursor-pointer top-0 left-0 right-0 bottom-0 rounded-full transition-all duration-300 shadow-inner ${
                  formData.is_default 
                    ? 'bg-linear-to-r from-amber-500 to-amber-600' 
                    : 'bg-linear-to-r from-gray-300 to-gray-400'
                } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span 
                  className={`absolute h-5 w-5 left-1 top-1 bg-white rounded-full transition-all duration-300 shadow-md ${
                    formData.is_default ? 'translate-x-7' : ''
                  }`}
                />
              </label>
            </div>
          </div>
        )}

        {/* Submit Buttons */}
        {profileMode && editing ? (
          <div className="pt-4">
            {/* Buttons are in the header */}
          </div>
        ) : !profileMode ? (
          <div className="pt-4">
            <div className="relative group">
              <Button
                type="submit"
                loading={loading}
                variant="primary"
                disabled={!isSaveEnabled()}
                className={`w-full py-4 text-lg font-semibold text-white transform transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl ${
                  isSaveEnabled() && !loading
                    ? 'bg-linear-to-r from-emerald-500 via-emerald-600 to-emerald-700 hover:from-emerald-600 hover:via-emerald-700 hover:to-emerald-800 focus:ring-4 focus:ring-emerald-500/30 focus:ring-offset-2'
                    : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                    <FiCheck className="w-4 h-4" />
                  </div>
                  <span>Save & Continue</span>
                  <FiArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Button>
              
              <div className="absolute inset-0 bg-linear-to-r from-amber-500/20 to-emerald-500/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10 rounded-xl" />
            </div>
            
            <div className="pt-3">
              <p className="text-xs text-gray-500 text-center flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                Your address information is secure and encrypted
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              </p>
            </div>
          </div>
        ) : null}
      </form>
    </div>
  );
}