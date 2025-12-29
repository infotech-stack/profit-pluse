// app/components/profile/profile-info.tsx
'use client';

import { FiEdit, FiSave, FiCheck, FiX, FiUser, FiMail, FiPhone, FiCalendar, FiClock, FiShield, FiCamera, FiUpload } from 'react-icons/fi';
import { InputField } from '@/app/components/ui/input-field';
import { UserProfile } from '@/src/types/profile';

interface ProfileInfoProps {
  profile: UserProfile;
  profileEditing: boolean;
  formData: {
    full_name: string;
    phone: string;
    avatar_url: string;
  };
  uploading: boolean;
  dragOver: boolean;
  saving: boolean;
  onEditToggle: () => void;
  onCancel: () => void;
  onSave: () => void;
  onFormChange: (field: 'full_name' | 'phone', value: string) => void;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onDrop: (event: React.DragEvent<HTMLDivElement>) => void;
  onDragOver: (event: React.DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  onImageRemove: () => void;
  triggerFileInput: () => void;
  hasProfileChanges: () => boolean;
}

export default function ProfileInfo({
  profile,
  profileEditing,
  formData,
  uploading,
  dragOver,
  saving,
  onEditToggle,
  onCancel,
  onSave,
  onFormChange,
  onFileChange,
  onDrop,
  onDragOver,
  onDragLeave,
  onImageRemove,
  triggerFileInput,
  hasProfileChanges
}: ProfileInfoProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Card Header with Actions */}
      <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Personal Information</h2>
            <p className="text-sm text-slate-600 mt-1">Your basic profile details and information</p>
          </div>
          
          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            {profileEditing ? (
              <>
                <button
                  onClick={onCancel}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 bg-white text-slate-700 hover:bg-slate-50 border border-slate-300 hover:border-slate-400"
                >
                  Cancel
                </button>
                <button
                  onClick={onSave}
                  disabled={!hasProfileChanges() || saving}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
                    hasProfileChanges() && !saving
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
                Edit Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Profile Content */}
      <div className="p-6">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Column - Profile Image & Basic Info */}
          <div className="w-full lg:w-auto flex justify-center lg:block">
            <div className="text-center max-w-xs">
              {/* Profile Image Container with Drag & Drop */}
              <div className="relative inline-block">
                <div
                  className={`
                    relative rounded-2xl border-4 border-white shadow-lg overflow-hidden
                    bg-linear-to-br from-emerald-50 to-amber-50
                    w-40 h-40
                    ${dragOver ? 'ring-4 ring-emerald-400 ring-opacity-50' : ''}
                    ${profileEditing ? 'cursor-pointer hover:shadow-xl transition-all duration-200' : ''}
                  `}
                  onClick={profileEditing ? triggerFileInput : undefined}
                  onDrop={profileEditing ? onDrop : undefined}
                  onDragOver={profileEditing ? onDragOver : undefined}
                  onDragLeave={profileEditing ? onDragLeave : undefined}
                >
                  {formData.avatar_url ? (
                    <img 
                      src={formData.avatar_url} 
                      alt="Profile" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FiUser className="w-16 h-16 text-emerald-400" />
                    </div>
                  )}

                  {/* Uploading Overlay */}
                  {uploading && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-2xl">
                      <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}

                  {/* Drag Overlay */}
                  {dragOver && (
                    <div className="absolute inset-0 bg-emerald-500 bg-opacity-20 flex items-center justify-center rounded-2xl">
                      <FiUpload className="w-8 h-8 text-white" />
                    </div>
                  )}
                </div>

                {/* Edit Button */}
                {profileEditing && !uploading && (
                  <button
                    onClick={triggerFileInput}
                    className="absolute -bottom-2 -right-2 flex items-center justify-center w-10 h-10 bg-white rounded-xl shadow-lg border border-slate-200 hover:border-emerald-300 hover:shadow-xl transition-all duration-200"
                  >
                    <FiCamera className="w-4 h-4 text-emerald-600" />
                  </button>
                )}

                {/* Remove Button */}
                {profileEditing && formData.avatar_url && !uploading && (
                  <button
                    onClick={onImageRemove}
                    className="absolute -bottom-2 -left-2 flex items-center justify-center w-10 h-10 bg-white rounded-xl shadow-lg border border-slate-200 hover:border-amber-300 hover:shadow-xl transition-all duration-200"
                  >
                    <FiX className="w-4 h-4 text-amber-600" />
                  </button>
                )}

                {/* Hidden File Input */}
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={onFileChange}
                  className="hidden"
                />
              </div>

              {/* User Basic Info */}
              <div className="mt-4 space-y-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {profile.full_name || 'No name set'}
                  </h3>
                  {/* Role Badge */}
                  <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium mt-2 ${
                    profile.role === 'admin' 
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                      : profile.role === 'customer'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-slate-50 text-slate-700 border border-slate-200'
                  }`}>
                    <FiShield className="w-3 h-3 mr-1" />
                    <span className="capitalize">{profile.role}</span>
                  </div>
                </div>

                {/* Verification Status */}
                <div className="space-y-2 pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Email Verified</span>
                    {profile.email_verified ? (
                      <span className="text-emerald-600 font-medium flex items-center gap-1">
                        <FiCheck className="w-3 h-3" />
                        Verified
                      </span>
                    ) : (
                      <span className="text-amber-600 font-medium flex items-center gap-1">
                        <FiX className="w-3 h-3" />
                        Pending
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Phone Verified</span>
                    {profile.phone_verified ? (
                      <span className="text-emerald-600 font-medium flex items-center gap-1">
                        <FiCheck className="w-3 h-3" />
                        Verified
                      </span>
                    ) : (
                      <span className="text-amber-600 font-medium flex items-center gap-1">
                        <FiX className="w-3 h-3" />
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Upload Instructions */}
              {profileEditing && (
                <div className="mt-3 text-center space-y-1">
                  <p className="text-xs text-slate-500">
                    Click the camera icon to upload a new profile picture
                  </p>
                  <p className="text-xs text-slate-400">
                    Supports JPG, PNG, GIF • Max 5MB
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Form Fields */}
          <div className="flex-1 min-w-0 w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name Field using InputField component */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Full Name
                </label>
                {profileEditing ? (
                  <InputField
                    placeholder="Enter your full name"
                    value={formData.full_name}
                    onChange={(value) => onFormChange('full_name', value)}
                    autoFocus={false}
                    disabled={!profileEditing}
                  />
                ) : (
                  <div className="px-4 py-3 bg-slate-50 rounded-xl border border-transparent">
                    <p className="text-slate-900">
                      {profile.full_name || 'Not set'}
                    </p>
                  </div>
                )}
              </div>

              {/* Email Field (Read-only) using InputField component */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Email Address
                </label>
                <InputField
                  icon={<FiMail className="w-5 h-5" />}
                  type="email"
                  placeholder="Email address"
                  value={profile.email}
                  onChange={() => {}} // Read-only, no change handler
                  disabled={true}
                  required={false}
                />
                {profile.email_verified && (
                  <div className="mt-1 text-xs text-emerald-600 flex items-center gap-1">
                    <FiCheck className="w-3 h-3" />
                    Email verified
                  </div>
                )}
              </div>

              {/* Phone Field using InputField component */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Phone Number
                </label>
                {profileEditing ? (
                  <InputField
                    icon={<FiPhone className="w-5 h-5" />}
                    type="tel"
                    placeholder="Enter your phone number"
                    value={formData.phone}
                    onChange={(value) => onFormChange('phone', value)}
                    disabled={!profileEditing}
                  />
                ) : (
                  <InputField
                    icon={<FiPhone className="w-5 h-5" />}
                    type="tel"
                    placeholder="Phone number"
                    value={profile.phone || 'Not set'}
                    onChange={() => {}} // Read-only when not editing
                    disabled={true}
                  />
                )}
                {profile.phone_verified && profile.phone && (
                  <div className="mt-1 text-xs text-emerald-600 flex items-center gap-1">
                    <FiCheck className="w-3 h-3" />
                    Phone verified
                  </div>
                )}
              </div>

              {/* Account Creation Date - Display only */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Member Since
                </label>
                <div className="flex items-center gap-3 py-3 px-4 bg-emerald-50 rounded-xl border border-emerald-100">
                  <FiCalendar className="w-5 h-5 text-emerald-500 shrink-0" />
                  <span className="text-slate-900 text-sm">
                    {new Date(profile.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
              </div>

              {/* Last Sign In - Display only */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Last Sign In
                </label>
                <div className="flex items-center gap-3 py-3 px-4 bg-amber-50 rounded-xl border border-amber-100">
                  <FiClock className="w-5 h-5 text-amber-500 shrink-0" />
                  <span className="text-slate-900 text-sm">
                    {profile.last_sign_in_at ? new Date(profile.last_sign_in_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}