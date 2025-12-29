'use client';

import { useState, useEffect } from 'react';
import { InputField } from '@/app/components/ui/input-field'; 
import { FiUser, FiPhone, FiTruck, FiFileText, FiCheck, FiX, FiEye, FiEyeOff, FiImage, FiFile, FiLock, FiAlertTriangle, FiPlus, FiMapPin, FiHome, FiGlobe } from 'react-icons/fi';
import { FaCar, FaRegAddressCard } from 'react-icons/fa';
import { GiSteeringWheel } from 'react-icons/gi';
import { Driver } from '@/src/types/driver';

interface DriverFormProps {
  session: any;
  driver?: Driver | null;
  onSubmit: (data: any) => Promise<void>;
  onCancel: () => void;
}

export function DriverForm({ session, driver, onSubmit, onCancel }: DriverFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    password: '',
    vehicle_type: '',
    vehicle_number: '',
    driver_license_no: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India'
  });
  
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [licensePic, setLicensePic] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const [licensePreview, setLicensePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{
    profile: number | null;
    license: number | null;
  }>({ profile: null, license: null });

  const isEditing = !!driver;

  useEffect(() => {
    if (driver) {
      setFormData({
        name: driver.name || '',
        phone: driver.phone || '',
        password: '********',
        vehicle_type: driver.vehicle_type || '',
        vehicle_number: driver.vehicle_number || '',
        driver_license_no: driver.driver_license_no || '',
        address_line1: driver.address_line1 || '',
        address_line2: driver.address_line2 || '',
        city: driver.city || '',
        state: driver.state || '',
        pincode: driver.pincode || '',
        country: driver.country || 'India'
      });
      setPasswordChanged(false);
      
      // Set previews for existing images
      if (driver.profile_image) {
        setProfilePreview(driver.profile_image);
      }
      if (driver.license_image) {
        setLicensePreview(driver.license_image);
      }
    } else {
      resetForm();
    }
  }, [driver]);
useEffect(() => {
  return () => {
    // Clean up object URLs
    if (profilePreview) URL.revokeObjectURL(profilePreview);
    if (licensePreview) URL.revokeObjectURL(licensePreview);
  };
}, []);
  const handleInputChange = (field: keyof typeof formData) => (value: string) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);
    
    if (field === 'password' && isEditing) {
      setPasswordChanged(value !== '********' && value.length > 0);
    }
  };

const handleFileChange = (field: 'profilePic' | 'licensePic') => (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (file) {
    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      alert('Only JPEG, PNG, and WebP images are allowed');
      return;
    }
    
    // Revoke previous URL if exists
    if (field === 'profilePic' && profilePreview) {
      URL.revokeObjectURL(profilePreview);
    } else if (field === 'licensePic' && licensePreview) {
      URL.revokeObjectURL(licensePreview);
    }
    
    if (field === 'profilePic') {
      setProfilePic(file);
      const previewUrl = URL.createObjectURL(file);
      setProfilePreview(previewUrl);
    } else {
      setLicensePic(file);
      const previewUrl = URL.createObjectURL(file);
      setLicensePreview(previewUrl);
    }
  }
};

  const uploadImage = async (driverId: string, type: 'profile' | 'license', file: File): Promise<string | null> => {
    if (!session?.access_token) {
      throw new Error('Authentication required');
    }

    const formData = new FormData();
    formData.append('driverId', driverId);
    formData.append('type', type);
    formData.append('file', file);

    try {
      setUploadProgress(prev => ({
        ...prev,
        [type]: 0
      }));

      const response = await fetch('/api/admin/driver', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to upload ${type} image`);
      }

      const result = await response.json();
      
      setUploadProgress(prev => ({
        ...prev,
        [type]: 100
      }));

      // Clear progress after 1 second
      setTimeout(() => {
        setUploadProgress(prev => ({
          ...prev,
          [type]: null
        }));
      }, 1000);

      return result.url;

    } catch (error) {
      console.error(`Error uploading ${type} image:`, error);
      setUploadProgress(prev => ({
        ...prev,
        [type]: null
      }));
      throw error;
    }
  };




  // Add this function at the top level of your DriverForm component
const uploadDriverImage = async (driverId: string, type: 'profile' | 'license', file: File): Promise<string | null> => {
  if (!session?.access_token) {
    throw new Error('Authentication required');
  }

  const formData = new FormData();
  formData.append('driverId', driverId);
  formData.append('type', type);
  formData.append('file', file);

  try {
    // Set upload progress
    setUploadProgress(prev => ({
      ...prev,
      [type]: 0
    }));

    // Use PUT for editing, POST for creating new driver
    const method = isEditing ? 'PUT' : 'POST';
    const response = await fetch('/api/admin/driver', {
      method,
      headers: {
        'Authorization': `Bearer ${session.access_token}`
      },
      body: formData
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Failed to upload ${type} image`);
    }

    const result = await response.json();
    
    setUploadProgress(prev => ({
      ...prev,
      [type]: 100
    }));

    // Clear progress after 1 second
    setTimeout(() => {
      setUploadProgress(prev => ({
        ...prev,
        [type]: null
      }));
    }, 1000);

    return result.url;

  } catch (error) {
    console.error(`Error uploading ${type} image:`, error);
    setUploadProgress(prev => ({
      ...prev,
      [type]: null
    }));
    throw error;
  }
};

const localHandleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  if (!session) {
    alert('Admin authentication required. Please login.');
    return;
  }

  // Basic Validation
  if (!formData.name || !formData.phone || (!isEditing && !formData.password) || 
      !formData.address_line1 || !formData.city || !formData.state || !formData.pincode) {
    alert('Please fill in all required fields (Name, Phone, Password for new driver, and Address fields).');
    return;
  }

  setIsSubmitting(true);

  try {
    let payload: any = {
      name: formData.name,
      phone: formData.phone,
      vehicle_type: formData.vehicle_type,
      vehicle_number: formData.vehicle_number,
      driver_license_no: formData.driver_license_no,
      address_line1: formData.address_line1,
      address_line2: formData.address_line2 || null,
      city: formData.city,
      state: formData.state,
      pincode: formData.pincode,
      country: formData.country
    };

    // Add password for new driver creation
    if (!isEditing) {
      payload.password = formData.password;
    }

    let driverId: string;

    if (isEditing) {
      payload.id = driver?.id;
      driverId = driver!.id;
      
      if (passwordChanged && formData.password && formData.password !== '********') {
        payload.password = formData.password;
      }

      // Update driver first (excluding images)
      const updateResponse = await fetch('/api/admin/driver', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!updateResponse.ok) {
        const errorData = await updateResponse.json();
        throw new Error(errorData.error || 'Failed to update driver');
      }

      // Upload images after driver is updated
      const uploadPromises: Promise<string | null>[] = [];
      
      if (profilePic) {
        uploadPromises.push(uploadDriverImage(driverId, 'profile', profilePic));
      }
      if (licensePic) {
        uploadPromises.push(uploadDriverImage(driverId, 'license', licensePic));
      }

      // Wait for all uploads to complete
      await Promise.all(uploadPromises);

      // Refresh the driver list
      onSubmit(payload);
      onCancel();

    } else {
      // Create new driver first
      const response = await fetch('/api/admin/driver', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload) // Now includes password for new driver
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create driver');
      }

      const result = await response.json();
      driverId = result.driver.id;

      // Upload images after driver is created
      const uploadPromises: Promise<string | null>[] = [];

      if (profilePic) {
        uploadPromises.push(uploadDriverImage(driverId, 'profile', profilePic));
      }
      if (licensePic) {
        uploadPromises.push(uploadDriverImage(driverId, 'license', licensePic));
      }

      // Wait for all uploads to complete
      await Promise.all(uploadPromises);

      // Call parent's onSubmit to refresh the list
      onSubmit(payload);
      onCancel();
    }

  } catch (err: any) {
    console.error('Error saving driver:', err);
    alert(err.message || 'Failed to save driver. Please try again.');
  } finally {
    setIsSubmitting(false);
  }
};

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      password: '',
      vehicle_type: '',
      vehicle_number: '',
      driver_license_no: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India'
    });
    setProfilePic(null);
    setLicensePic(null);
    setProfilePreview(null);
    setLicensePreview(null);
    setShowPassword(false);
    setPasswordChanged(false);
    setUploadProgress({ profile: null, license: null });
  };

const removeImage = (type: 'profile' | 'license') => {
  if (type === 'profile') {
    if (profilePreview) {
      URL.revokeObjectURL(profilePreview);
    }
    setProfilePic(null);
    setProfilePreview(null);
    setUploadProgress(prev => ({ ...prev, profile: null }));
  } else {
    if (licensePreview) {
      URL.revokeObjectURL(licensePreview);
    }
    setLicensePic(null);
    setLicensePreview(null);
    setUploadProgress(prev => ({ ...prev, license: null }));
  }
};
  
  const labelClasses = "block text-sm font-semibold text-slate-700 mb-2";
  const inputIconClasses = "text-slate-400";

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
      <FormHeader 
        isEditing={isEditing} 
        onCancel={onCancel}
      />
      
      <form onSubmit={localHandleSubmit} className="space-y-8">
        {/* Driver Personal Information */}
        <section className="border border-slate-100 rounded-xl p-6 shadow-inner bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2 flex items-center gap-2">
                <FiUser className='text-emerald-600'/> Personal Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className={labelClasses}>Full Name *</label>
                    <InputField
                      icon={<FiUser className={inputIconClasses} />}
                      type="text"
                      placeholder="John Doe"
                      value={formData.name}
                      onChange={handleInputChange('name')}
                      required
                      className='shadow-sm'
                    />
                </div>

                <div>
                    <label className={labelClasses}>Phone Number *</label>
                    <InputField
                      icon={<FiPhone className={inputIconClasses} />}
                      type="tel"
                      placeholder="+1234567890"
                      value={formData.phone}
                      onChange={handleInputChange('phone')}
                      required
                      className='shadow-sm'
                    />
                </div>
            </div>
        </section>

        {/* Address Information */}
        <section className="border border-slate-100 rounded-xl p-6 shadow-inner bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2 flex items-center gap-2">
                <FiMapPin className='text-blue-600'/> Address Information
            </h3>
            <div className="space-y-4">
                <div>
                    <label className={labelClasses}>Address Line 1 *</label>
                    <InputField
                      icon={<FiHome className={inputIconClasses} />}
                      type="text"
                      placeholder="Street address, P.O. Box, Company name"
                      value={formData.address_line1}
                      onChange={handleInputChange('address_line1')}
                      required
                      className='shadow-sm'
                    />
                </div>

                <div>
                    <label className={labelClasses}>Address Line 2</label>
                    <InputField
                      icon={<FiHome className={inputIconClasses} />}
                      type="text"
                      placeholder="Apartment, suite, unit, building, floor, etc."
                      value={formData.address_line2}
                      onChange={handleInputChange('address_line2')}
                      className='shadow-sm'
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className={labelClasses}>City *</label>
                        <InputField
                          type="text"
                          placeholder="City"
                          value={formData.city}
                          onChange={handleInputChange('city')}
                          required
                          className='shadow-sm'
                        />
                    </div>

                    <div>
                        <label className={labelClasses}>State/Province *</label>
                        <InputField
                          type="text"
                          placeholder="State or Province"
                          value={formData.state}
                          onChange={handleInputChange('state')}
                          required
                          className='shadow-sm'
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className={labelClasses}>Postal Code *</label>
                        <InputField
                          type="text"
                          placeholder="ZIP or Postal Code"
                          value={formData.pincode}
                          onChange={handleInputChange('pincode')}
                          required
                          className='shadow-sm'
                        />
                    </div>

                    <div>
                        <label className={labelClasses}>Country</label>
                        <InputField
                          icon={<FiGlobe className={inputIconClasses} />}
                          type="text"
                          placeholder="Country"
                          value={formData.country}
                          onChange={handleInputChange('country')}
                          className='shadow-sm'
                        />
                        <p className="mt-1 text-xs text-slate-500">Default: India</p>
                    </div>
                </div>
            </div>
        </section>

        {/* Security and Credentials */}
        <section className="border border-slate-100 rounded-xl p-6 shadow-inner bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2 flex items-center gap-2">
                <FiLock className='text-amber-600'/> Credentials & License
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <PasswordField
                    isEditing={isEditing}
                    showPassword={showPassword}
                    passwordChanged={passwordChanged}
                    value={formData.password}
                    onChange={handleInputChange('password')}
                    onTogglePassword={() => setShowPassword(!showPassword)}
                    inputIconClasses={inputIconClasses}
                    labelClasses={labelClasses}
                />

                <div>
                    <label className={labelClasses}>Driver License No.</label>
                    <InputField
                      icon={<FaRegAddressCard className={inputIconClasses} />}
                      type="text"
                      placeholder="DL123456789"
                      value={formData.driver_license_no}
                      onChange={handleInputChange('driver_license_no')}
                      className='shadow-sm'
                    />
                </div>
            </div>
        </section>

        {/* Vehicle Information */}
        <section className="border border-slate-100 rounded-xl p-6 shadow-inner bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2 flex items-center gap-2">
                <GiSteeringWheel className='text-blue-600'/> Vehicle Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div>
        <label className={labelClasses}>Vehicle Type</label>
        <div className="relative">
            <FiTruck className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${inputIconClasses}`} />
            <select
                value={formData.vehicle_type}
                onChange={(e) => handleInputChange('vehicle_type')(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 shadow-sm appearance-none"
            >
                <option value="">Select Vehicle Type</option>
                <option value="bike/scooter">Bike/Scooter</option>
                <option value="car">Car</option>
                <option value="van">Van</option>
                <option value="cycle">Cycle</option>
                <option value="none">None</option>
            </select>
            
            </div>
</div>
                <div>
                    <label className={labelClasses}>Vehicle Number (Plate) *</label>
                    <InputField
                      icon={<FaCar className={inputIconClasses} />}
                      type="text"
                      placeholder="ABC-1234"
                      value={formData.vehicle_number}
                      onChange={handleInputChange('vehicle_number')}
                      required
                      className='shadow-sm'
                    />
                </div>
            </div>
        </section>

        {/* Photo Upload Section */}
        <PhotoUploadSection
          profilePreview={profilePreview}
          licensePreview={licensePreview}
          isEditing={isEditing}
          uploadProgress={uploadProgress}
          onProfileChange={handleFileChange('profilePic')}
          onLicenseChange={handleFileChange('licensePic')}
          onRemoveProfile={() => removeImage('profile')}
          onRemoveLicense={() => removeImage('license')}
        />

        {/* Action Buttons */}
        <div className="pt-4 border-t border-slate-200 flex gap-4">
            <button
                type="button"
                onClick={onCancel}
                disabled={isSubmitting}
                className="py-3 px-6 rounded-xl font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors duration-200 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <FiX className='inline-block mr-2'/> Cancel
            </button>
            <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-3 px-6 rounded-xl font-bold text-white transition-colors duration-200 bg-linear-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/40"
            >
                <SubmitButtonContent isSubmitting={isSubmitting} isEditing={isEditing} />
            </button>
        </div>
      </form>
    </div>
  );
}

// Sub-components for DriverForm (Redesigned)
function FormHeader({ isEditing, onCancel }: { isEditing: boolean; onCancel: () => void }) {
  return (
    <div className="flex items-center justify-between mb-8 border-b border-slate-200 pb-4">
      <div className='flex items-center gap-3'>
        <div className={`p-3 rounded-xl shadow-lg ${isEditing ? 'bg-amber-500 shadow-amber-500/30' : 'bg-emerald-600 shadow-emerald-500/30'}`}>
            <GiSteeringWheel className="text-white text-2xl" />
        </div>
        <div>
            <h2 className="text-xl font-bold text-slate-900">
            {isEditing ? 'Edit Driver Record' : 'Register New Driver'}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
            {isEditing ? `Updating driver information` : 'Securely add a new driver to your operational fleet'}
            </p>
        </div>
      </div>
      <button
        onClick={onCancel}
        disabled={false}
        className="text-slate-500 hover:text-slate-700 p-2.5 hover:bg-slate-100 rounded-full transition-colors disabled:opacity-50"
        title="Close Form"
      >
        <FiX size={20} />
      </button>
    </div>
  );
}

function PasswordField({ isEditing, showPassword, passwordChanged, value, onChange, onTogglePassword, inputIconClasses, labelClasses }: any) {
  return (
    <div>
      <label className={labelClasses}>
        {isEditing ? 'New Password' : 'Password'} *
      </label>
      <div className="relative">
        <InputField
          icon={<FiLock className={inputIconClasses} />}
          type={showPassword ? "text" : "password"}
          placeholder={isEditing ? "Leave blank to keep current" : "••••••••"}
          value={value}
          onChange={onChange}
          required={!isEditing}
          className='shadow-sm'
        />
        <button
          type="button"
          onClick={onTogglePassword}
          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
        >
          {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
        </button>
      </div>
      {isEditing && (
        <p className={`mt-1 text-xs font-medium ${passwordChanged ? 'text-emerald-600' : 'text-slate-500'}`}>
          {passwordChanged ? 'Password will be updated on save.' : 'Leave blank to preserve the current password.'}
        </p>
      )}
      {!isEditing && (
        <p className="mt-1 text-xs text-slate-500 font-medium">
          Required for initial account creation.
        </p>
      )}
    </div>
  );
}

function PhotoUploadSection({ profilePreview, licensePreview, isEditing, uploadProgress, onProfileChange, onLicenseChange, onRemoveProfile, onRemoveLicense }: any) {
  return (
    <div className="border border-slate-200 rounded-2xl p-6 bg-white shadow-xl">
      <h3 className="text-xl font-bold text-slate-900 mb-6 border-b border-slate-100 pb-3 flex items-center gap-2">
        <FiImage className='text-emerald-600'/> Document and Photo Uploads
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <PhotoUpload
          label="Driver Profile Photo"
          preview={profilePreview}
          isEditing={isEditing}
          progress={uploadProgress.profile}
          onChange={onProfileChange}
          onRemove={onRemoveProfile}
          icon={FiUser}
          color="amber"
          type="Profile"
        />

        <PhotoUpload
          label="Driver License Picture"
          preview={licensePreview}
          isEditing={isEditing}
          progress={uploadProgress.license}
          onChange={onLicenseChange}
          onRemove={onRemoveLicense}
          icon={FiFile}
          color="emerald"
          type="License"
        />
      </div>
    </div>
  );
}

function PhotoUpload({ label, preview, isEditing, progress, onChange, onRemove, icon: Icon, color, type }: any) {
  const isAmber = color === 'amber';
  const baseColor = isAmber ? 'amber' : 'emerald';
  
  return (
    <div className='bg-slate-50/50 p-4 rounded-xl border border-slate-200 shadow-inner'>
      <label className="block text-sm font-semibold text-slate-700 mb-3">{label}</label>
      
      {preview ? (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-slate-600 font-medium">Current/New {type}:</p>
            {progress !== null && progress !== 100 && (
              <span className="text-xs font-semibold text-emerald-600">
                Uploading... {progress}%
              </span>
            )}
          </div>
          <div className="relative inline-block group">
            <img
              src={preview}
              alt="Preview"
              className="w-40 h-40 object-cover rounded-xl border border-slate-300 shadow-md"
            />
            <button
              type="button"
              onClick={onRemove}
              className="absolute -top-2 -right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors shadow-lg"
              title={`Remove ${type} photo`}
            >
              <FiX size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-4 p-6 border-2 border-dashed border-slate-300 rounded-xl text-center flex flex-col items-center justify-center">
          <Icon className={`w-8 h-8 text-${baseColor}-400 mb-2`} />
          <p className="text-sm text-slate-500 font-medium">No {type} photo selected</p>
        </div>
      )}
      
      <div className="mt-2">
        <label className={`block w-full cursor-pointer bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors shadow-sm`}>
          <span className={`flex items-center gap-2 justify-center text-${baseColor}-700`}>
              <FiPlus size={16} /> {isEditing && preview ? `Change ${type}` : `Upload ${type}`}
          </span>
          <input
            type="file"
            accept="image/*"
            onChange={onChange}
            className="sr-only"
          />
        </label>
        <p className="mt-1 text-xs text-slate-500 font-medium text-center">
          Max file size: 5MB (JPG, PNG, WebP)
        </p>
      </div>
    </div>
  );
}

function SubmitButtonContent({ isSubmitting, isEditing }: { isSubmitting: boolean; isEditing: boolean }) {
  return (
    <span className="flex items-center justify-center">
      {isSubmitting ? (
        <>
          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          {isEditing ? 'Updating...' : 'Creating...'}
        </>
      ) : (
        <>
          <FiCheck className='mr-2'/> {isEditing ? 'Update Driver Record' : 'Create Driver Account'}
        </>
      )}
    </span>
  );
}