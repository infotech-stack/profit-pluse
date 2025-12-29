// app/dashboard/my-profile/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/src/lib/auth-context';
import { UserProfile } from '@/src/types/profile';
import { FiEdit, FiSave, FiCheck, FiX, FiUser, FiMail, FiPhone, FiCalendar, FiClock, FiShield, FiCamera, FiUpload, FiLogOut, FiMapPin } from 'react-icons/fi';
import { supabase } from '@/src/lib/supabase-client';
import { uploadAvatar } from '@/src/lib/uploadAvatar';
import { InputField } from '@/app/components/ui/input-field';
import AddressForm from '@/app/components/address-form';
import ProfileInfo from './profile-info';
import AddressSection from './address-section';

export default function MyProfilePage() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileEditing, setProfileEditing] = useState(false); // Renamed for clarity
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    avatar_url: ''
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [addressData, setAddressData] = useState<any>(null);
  const [loadingAddress, setLoadingAddress] = useState(false);
  const [addressEditing, setAddressEditing] = useState(false); // Separate state for address

  // Fetch user profile on component mount
  useEffect(() => {
    fetchProfile();
  }, []);

  // Fetch address when profile is loaded and user is customer
  useEffect(() => {
    if (profile && profile.role === 'customer') {
      fetchAddress();
    }
  }, [profile]);

  // Fetch user profile from Supabase
  const fetchProfile = async () => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      
      if (!currentUser) {
        console.error('No authenticated user found');
        return;
      }

      // Transform Supabase user data to UserProfile type
      const userProfile: UserProfile = {
        id: currentUser.id,
        email: currentUser.email!,
        phone: currentUser.user_metadata?.phone || currentUser.phone,
        full_name: currentUser.user_metadata?.full_name || currentUser.user_metadata?.name || null,
        avatar_url: currentUser.user_metadata?.avatar_url || currentUser.user_metadata?.picture || null,
        email_verified: !!currentUser.email_confirmed_at,
        phone_verified: !!currentUser.phone_confirmed_at,
        role: currentUser.user_metadata?.role || 'user',
        created_at: currentUser.created_at!,
        last_sign_in_at: currentUser.last_sign_in_at,
        updated_at: currentUser.updated_at!
      };

      setProfile(userProfile);
      setFormData({
        full_name: userProfile.full_name || '',
        phone: userProfile.phone || '',
        avatar_url: userProfile.avatar_url || ''
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch address data for customers using API route
// app/dashboard/my-profile/page.tsx - Update fetchAddress function
// Fetch address data for customers using API route
// In the fetchAddress function, ensure we get the complete address data:
const fetchAddress = async () => {
  if (!profile) return;
  
  try {
    setLoadingAddress(true);
    
    // Get the current session token
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      console.error('No access token found');
      return;
    }

    // Call your API route
    const response = await fetch('/api/user/address', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch address: ${response.status}`);
    }

    const result = await response.json();
    
    if (result.success) {
      // Use the first address if available
      if (result.addresses && result.addresses.length > 0) {
        // Get the default address or the first one
        const defaultAddress = result.addresses.find((addr: any) => addr.is_default) || result.addresses[0];
        setAddressData(defaultAddress);
      } else {
        setAddressData(null);
      }
    } else {
      console.error('API returned error:', result.error);
      setAddressData(null);
    }
  } catch (error) {
    console.error('Error fetching address:', error);
    // Fallback: try direct Supabase query
    try {
      const { data, error: supabaseError } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', profile.id)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!supabaseError && data) {
        setAddressData(data);
      } else {
        setAddressData(null);
      }
    } catch (fallbackError) {
      console.error('Fallback fetch failed:', fallbackError);
      setAddressData(null);
    }
  } finally {
    setLoadingAddress(false);
  }
};

  // Handle file upload for profile picture
  const handleFileUpload = async (file: File) => {
    if (!profile) return;
    
    try {
      setUploading(true);
      const publicUrl = await uploadAvatar(supabase, file, profile.id);

      await supabase.auth.updateUser({
        data: { avatar_url: publicUrl }
      });

      setFormData(prev => ({ ...prev, avatar_url: publicUrl }));
      fetchProfile(); // Refresh profile data

    } catch (err) {
      console.error('Upload failed:', err);
      alert('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  // Handle file input change
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) validateAndUploadFile(file);
  };

  // Handle drag and drop events
  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    
    const file = event.dataTransfer.files[0];
    if (file) validateAndUploadFile(file);
  };

  // Validate and upload file
  const validateAndUploadFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      return;
    }

    handleFileUpload(file);
  };

  // Trigger file input click
  const triggerFileInput = () => {
    const fileInput = document.getElementById('avatar-upload') as HTMLInputElement;
    fileInput?.click();
  };

  // Remove profile image
  const handleImageRemove = async () => {
    try {
      setUploading(true);
      await supabase.auth.updateUser({
        data: { avatar_url: null }
      });

      setFormData(prev => ({ ...prev, avatar_url: '' }));
      fetchProfile();
    } catch (error) {
      console.error('Error removing image:', error);
      alert('Failed to remove profile image');
    } finally {
      setUploading(false);
    }
  };

  // Save profile changes
  const handleProfileSave = async () => {
    setSaving(true);
    try {
      await supabase.auth.updateUser({
        data: {
          ...(formData.full_name && { full_name: formData.full_name }),
          ...(formData.phone && { phone: formData.phone }),
          ...(formData.avatar_url && { avatar_url: formData.avatar_url })
        }
      });

      fetchProfile(); // Refresh profile
      setProfileEditing(false);
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  // Cancel profile editing
  const handleProfileCancel = () => {
    fetchProfile(); // Reset form data
    setProfileEditing(false);
  };

  // Handle form field changes using InputField component
  const handleFormChange = (field: 'full_name' | 'phone', value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Check if profile form has changes
  const hasProfileChanges = () => {
    if (!profile) return false;
    return formData.full_name !== (profile.full_name || '') ||
           formData.phone !== (profile.phone || '') ||
           formData.avatar_url !== (profile.avatar_url || '');
  };

  // Handle user logout
  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  // Handle address save using API route
// app/dashboard/my-profile/page.tsx - Update handleAddressSave function
// Handle address save using API route
// In app/dashboard/my-profile/page.tsx
// Update the handleAddressSave function:

const handleAddressSave = async (addressData: any) => {
  try {
    if (!profile) return;
    
    setSaving(true);
    
    // Get the current session token
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error('No access token found');
    }

    // Determine if we have an existing address
    const isUpdate = addressData.id && addressData.id !== 'new';
    
    // Check if user already has any address
    if (!isUpdate) {
      // Check if user already has addresses
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      const response = await fetch('/api/user/address', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${currentSession?.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        if (result.addresses && result.addresses.length > 0) {
          // User already has addresses, update the first/default one
          addressData.id = result.addresses[0].id;
        }
      }
    }

    const method = addressData.id ? 'PUT' : 'POST';
    const endpoint = '/api/user/address';

    const response = await fetch(endpoint, {
      method: method,
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(addressData),
    });

    if (!response.ok) {
      throw new Error(`Failed to save address: ${response.status}`);
    }

    const result = await response.json();
    
    if (result.success) {
      setAddressData(result.address);
      setAddressEditing(false);
      fetchAddress();
      alert('Address saved successfully!');
    } else {
      throw new Error(result.error || 'Failed to save address');
    }
  } catch (error) {
    console.error('Error saving address:', error);
    alert('Failed to save address: ' + (error as Error).message);
  } finally {
    setSaving(false);
  }
};

  // Toggle address edit mode
  const toggleAddressEdit = () => {
    setAddressEditing(!addressEditing);
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
          <p className="text-slate-600">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Error state - no profile
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <FiX className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Failed to load profile</h2>
          <p className="text-slate-600">Please try refreshing the page</p>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header with Logout */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
            <p className="text-slate-600 mt-2">Manage your personal information and account settings</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 hover:border-amber-300 flex items-center gap-2 shadow-sm"
          >
            <FiLogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        <div className="space-y-8">
          {/* Profile Info Component */}
          <ProfileInfo
            profile={profile}
            profileEditing={profileEditing}
            formData={formData}
            uploading={uploading}
            dragOver={dragOver}
            saving={saving}
            onEditToggle={() => setProfileEditing(!profileEditing)}
            onCancel={handleProfileCancel}
            onSave={handleProfileSave}
            onFormChange={handleFormChange}
            onFileChange={handleFileChange}
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onImageRemove={handleImageRemove}
            triggerFileInput={triggerFileInput}
            hasProfileChanges={hasProfileChanges}
          />

          {/* Address Section - Only for customers */}
       {profile.role === 'customer' && (
  <AddressSection
    addressData={addressData}
    loadingAddress={loadingAddress}
    addressEditing={addressEditing}
    saving={saving}
    onAddressSave={handleAddressSave}
    onEditToggle={toggleAddressEdit}
    onAddressCancel={() => {
      fetchAddress(); // Reset to original data
      setAddressEditing(false);
    }}
  />
)}
        </div>
      </div>
    </div>
  );
}