import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ASSIGNMENT_STATUS, 
  DRIVER_STATUS 
} from '@/src/lib/constants/driverConstants';
import { 
  ApiResponse, 
  Assignment, 
  DashboardStats, 
  DriverProfile, 
  EditProfileForm,
  AssignmentsApiResponse,
  ProfileApiResponse,
  StatusUpdateApiResponse 
} from '../types/driver';
import {
  calculateEarnings,
  showNotificationMessage,
  getCurrentLocation,
  getActionButtons,
  getStatusColor,
  getStatusIcon,
  getVehicleTypeLabel,
  formatTime,
  formatDriverDate
} from '@/src/lib/utils/driverUtils';

export function useDriverDashboard() {
  const router = useRouter();
  
  // Dashboard state
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [completedDeliveries, setCompletedDeliveries] = useState<Assignment[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    total: 0,
    delivered: 0,
    pending: 0,
    in_progress: 0
  });
  const [driverStatus, setDriverStatus] = useState<string>(DRIVER_STATUS.ACTIVE);
  
  // Profile state
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  
  // Shared state
  const [loading, setLoading] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [newAssignment, setNewAssignment] = useState<Assignment | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Profile form state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState<EditProfileForm>({
    name: '',
    vehicle_number: '',
    driver_license_no: '',
    vehicle_type: 'bike' as 'bike' | 'cycle' | 'van' | 'none',
    password: '',
    confirmPassword: '',
    address_line1:'',
    address_line2:'',
    city:'',
    state:'',
    pincode:'',
    country:'',
  });
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Refs to track state
  const isInitialized = useRef(false);
  const isFetching = useRef(false);
  const assignmentsRef = useRef<Assignment[]>([]);

  // ========== AUTH HELPERS ==========
  const getToken = useCallback(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('driver_token');
    }
    return null;
  }, []);

  const checkAuth = useCallback(() => {
    const token = getToken();
    if (!token) {
      router.push('/driver/login');
      return false;
    }
    return true;
  }, [getToken, router]);

  const handleAuthError = useCallback((statusCode: number) => {
    if (statusCode === 401 || statusCode === 403) {
      setError('Session expired. Please login again.');
      if (typeof window !== 'undefined') {
        localStorage.removeItem('driver_token');
        localStorage.removeItem('driver_data');
      }
      router.push('/driver/login');
      return true;
    }
    return false;
  }, [router]);

  // ========== FETCH HELPER ==========
  const fetchApi = useCallback(async <T extends ApiResponse>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<T> => {
    const token = getToken();
    
    const defaultHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      defaultHeaders['Authorization'] = `Bearer ${token}`;
    }
    
    const config: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };
    
    try {
      const response = await fetch(endpoint, config);
      const data = await response.json();
      
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          handleAuthError(response.status);
        }
        return {
          success: false,
          error: data.error || data.message || `HTTP ${response.status}: ${response.statusText}`,
        } as T;
      }
      
      return {
        success: true,
        ...data,
      } as T;
    } catch (err: any) {
      console.error(`API Error (${endpoint}):`, err);
      return {
        success: false,
        error: err.message || 'Network error',
      } as T;
    }
  }, [getToken, handleAuthError]);

  // ========== FETCH FUNCTIONS ==========
  const fetchDriverProfile = useCallback(async (showLoader: boolean = true) => {
    if (!checkAuth()) return;

    if (showLoader) {
      setProfileLoading(true);
    }
    
    try {
      const result = await fetchApi<ProfileApiResponse>('/api/driver/profile');
      
      if (result.success && result.driver) {
        const driverData = result.driver;
        setDriverProfile(driverData);
        
        // Initialize edit form only if we're not already editing
        if (!isEditingProfile) {
          setEditForm({
            name: driverData.name || '',
            vehicle_number: driverData.vehicle_number || '',
            driver_license_no: driverData.driver_license_no || '',
            vehicle_type: driverData.vehicle_type || 'bike',
            password: '',
            confirmPassword: '',
           
            address_line1:driverData.address_line1 || '',
            address_line2:driverData.address_line2 || '',
            city:driverData.city || '',
            state:driverData.state || '',
            pincode:driverData.pincode || '',
            country:driverData.country || '',
          });
        }
        
        // Update driver status from profile
        setDriverStatus(driverData.active_status);
        setError(null);
      } else {
        setError(result.error || 'Failed to load profile');
      }
    } catch (err: any) {
      console.error('Error fetching driver profile:', err);
      setError(err.message || 'Failed to load profile');
    } finally {
      if (showLoader) {
        setProfileLoading(false);
      }
    }
  }, [checkAuth, fetchApi, isEditingProfile]);

  const fetchDashboardData = useCallback(async (showLoader: boolean = true) => {
    if (!checkAuth() || isFetching.current) return;

    isFetching.current = true;
    
    if (showLoader) {
      setLoading(true);
    }
    
    try {
      const result = await fetchApi<AssignmentsApiResponse>('/api/driver/assignments');
      
      if (result.success) {
        const currentAssignmentIds = assignmentsRef.current.map((a: Assignment) => a.id);
        const newAssignments = result.active_assignments || [];
        
        // Check for new assignments
        const newAssign = newAssignments.find(
          (a: Assignment) => !currentAssignmentIds.includes(a.id)
        );
        
        if (newAssign) {
          setNewAssignment(newAssign);
          setShowNotification(true);
          // Auto-hide notification after 10 seconds
          setTimeout(() => setShowNotification(false), 10000);
        }

        setAssignments(newAssignments);
        assignmentsRef.current = newAssignments;
        setCompletedDeliveries(result.completed_deliveries || []);
        setStats(result.statistics || { total: 0, delivered: 0, pending: 0, in_progress: 0 });
        setError(null);
      } else {
        setError(result.error || 'Failed to fetch dashboard data');
      }
    } catch (err: any) {
      console.error('Error fetching dashboard data:', err);
      setError(err.message || 'Failed to fetch dashboard data');
    } finally {
      if (showLoader) {
        setLoading(false);
      }
      isFetching.current = false;
    }
  }, [checkAuth, fetchApi]);

  // ========== INITIALIZATION ==========
  useEffect(() => {
    if (!checkAuth() || isInitialized.current) return;

    const initializeData = async () => {
      isInitialized.current = true;
      
      // Fetch both profile and dashboard data sequentially to avoid race conditions
      await fetchDriverProfile(true);
      await fetchDashboardData(true);
    };

    initializeData();

    // Set up polling for new assignments ONLY when driver is active
    // and only poll dashboard data, not profile
    const interval = setInterval(() => {
      if (driverStatus === DRIVER_STATUS.ACTIVE && !isFetching.current) {
        fetchDashboardData(false); // Don't show loader for polling
      }
    }, 30000); // Poll every 30 seconds

    return () => {
      clearInterval(interval);
    };
  }, [checkAuth, driverStatus, fetchDashboardData, fetchDriverProfile]);

  // ========== ASSIGNMENT FUNCTIONS ==========
  const updateAssignmentStatus = useCallback(async (assignmentId: string, status: string, notes?: string) => {
    if (!checkAuth()) return;
    
    try {
      const location = await getCurrentLocation();
      const result = await fetchApi<StatusUpdateApiResponse>(
        `/api/driver/assignments/${assignmentId}/status`,
        {
          method: 'PUT',
          body: JSON.stringify({
            status,
            notes,
            location
          })
        }
      );

      if (result.success) {
        // Only refetch dashboard data, not profile
        fetchDashboardData(false);
        showNotificationMessage('Status updated successfully!', 'success');
      } else {
        showNotificationMessage(result.error || 'Failed to update status', 'error');
      }
    } catch (error: any) {
      console.error('Error updating status:', error);
      showNotificationMessage(error.message || 'Failed to update status', 'error');
    }
  }, [checkAuth, fetchApi, fetchDashboardData]);

  // ========== PROFILE FUNCTIONS ==========
  const updateDriverProfile = useCallback(async () => {
  if (!checkAuth()) return;

  // Validate password if changing
    if (showPasswordFields && editForm.password) {
      if (editForm.password.length < 6) {
        showNotificationMessage('Password must be at least 6 characters', 'error');
        return;
      }
      if (editForm.password !== editForm.confirmPassword) {
        showNotificationMessage('Passwords do not match', 'error');
        return;
      }
    }

  setSavingProfile(true);

  try {
    const updateData: any = {
      name: editForm.name,
      vehicle_type: editForm.vehicle_type,
      vehicle_number: editForm.vehicle_number,
      driver_license_no: editForm.driver_license_no,
      // ADD THESE ADDRESS FIELDS:
      address_line1: editForm.address_line1,
      address_line2: editForm.address_line2,
      city: editForm.city,
      state: editForm.state,
      pincode: editForm.pincode,
      country: editForm.country
    };

    // Only include password if it's being changed
    if (showPasswordFields && editForm.password) {
      updateData.password = editForm.password;
    }

    const result = await fetchApi<ProfileApiResponse>('/api/driver/profile', {
      method: 'PUT',
      body: JSON.stringify(updateData)
    });

    if (result.success && result.driver) {
      setDriverProfile(result.driver);
      setIsEditingProfile(false);
      setShowPasswordFields(false);
      setEditForm(prev => ({ ...prev, password: '', confirmPassword: '' }));
      showNotificationMessage('Profile updated successfully!', 'success');
    } else {
      showNotificationMessage(result.error || 'Failed to update profile', 'error');
    }
  } catch (error: any) {
    console.error('Error updating profile:', error);
    showNotificationMessage(error.message || 'Failed to update profile', 'error');
  } finally {
    setSavingProfile(false);
  }
  }, [checkAuth, editForm, showPasswordFields, fetchApi]);

  const uploadImage = useCallback(async (type: 'profile' | 'license', file: File) => {
    if (!checkAuth()) return;

    const formData = new FormData();
    formData.append('image', file);
    formData.append('type', type);

    const token = getToken();
    
    try {
      const response = await fetch('/api/driver/profile/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData
      });

      const data = await response.json();
      
      if (response.ok && data.success && data.url) {
        if (driverProfile) {
          const updatedProfile = type === 'profile' 
            ? { ...driverProfile, profile_image: data.url }
            : { ...driverProfile, license_image: data.url };
          setDriverProfile(updatedProfile);
        }
        showNotificationMessage('Image uploaded successfully!', 'success');
        return data.url;
      } else {
        if (response.status === 401 || response.status === 403) {
          handleAuthError(response.status);
        } else {
          showNotificationMessage(data.error || 'Failed to upload image', 'error');
        }
      }
    } catch (error: any) {
      console.error('Error uploading image:', error);
      showNotificationMessage(error.message || 'Failed to upload image', 'error');
    }
    return null;
  }, [checkAuth, driverProfile, getToken, handleAuthError]);

  // ========== DRIVER STATUS FUNCTIONS ==========
  const toggleDriverStatus = useCallback(async () => {
    if (!checkAuth()) return;

    const newStatus: string = 
      driverStatus === DRIVER_STATUS.ACTIVE ? DRIVER_STATUS.OFFLINE : DRIVER_STATUS.ACTIVE;
    
    // Optimistically update UI
    setDriverStatus(newStatus);
    
    try {
      const result = await fetchApi<StatusUpdateApiResponse>('/api/driver/status', {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      });

      if (!result.success) {
        // Revert status if update failed
        setDriverStatus(driverStatus);
        showNotificationMessage(result.error || 'Failed to update status', 'error');
      } else {
        showNotificationMessage(`Status changed to ${newStatus}`, 'success');
      }
    } catch (error: any) {
      console.error('Error updating driver status:', error);
      // Revert status if update failed
      setDriverStatus(driverStatus);
      showNotificationMessage(error.message || 'Failed to update status', 'error');
    }
  }, [driverStatus, checkAuth, fetchApi]);

  // ========== UTILITY FUNCTIONS ==========
  const handleLogout = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('driver_token');
      localStorage.removeItem('driver_data');
    }
    router.push('/driver/login');
  }, [router]);

  const formatDate = useCallback((dateInput: string | Date | undefined, options?: { includeTime?: boolean; locale?: string }) => {
    if (!dateInput) return 'N/A';
    
    try {
      const date = new Date(dateInput);
      const locale = options?.locale || 'en-IN';
      
      if (options?.includeTime) {
        return date.toLocaleDateString(locale, {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      }
      
      return date.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return 'Invalid date';
    }
  }, []);

  const formatCurrency = useCallback((amount: number, currency: string = 'INR', minimumFractionDigits: number = 0, maximumFractionDigits: number = 2) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: minimumFractionDigits,
      maximumFractionDigits: maximumFractionDigits
    }).format(amount);
  }, []);

  // ========== DERIVED VALUES ==========
  const successRate = stats.total > 0 ? Math.round((stats.delivered / stats.total) * 100) : 0;
  const earnings = calculateEarnings(assignments, completedDeliveries);

  return {
    // Dashboard State
    assignments,
    completedDeliveries,
    stats,
    driverStatus,
    loading,
    showNotification,
    newAssignment,
    successRate,
    earnings,
    error,
    
    // Profile State
    driverProfile,
    profileLoading,
    isEditingProfile,
    editForm,
    showPasswordFields,
    savingProfile,
    
    // Dashboard Actions
    setShowNotification,
    updateAssignmentStatus,
    toggleDriverStatus,
    handleLogout,
    fetchDashboardData: () => fetchDashboardData(true),
    
    // Profile Actions
    setIsEditingProfile,
    setEditForm,
    setShowPasswordFields,
    updateDriverProfile,
    uploadImage,
    fetchDriverProfile: () => fetchDriverProfile(true),
    
    // Helper Functions
    getActionButtons,
    getStatusColor,
    getStatusIcon,
    getVehicleTypeLabel,
    formatTime,
    formatDate,
    formatCurrency,
    formatDriverDate,
    showNotificationMessage,
    
    // Derived values
    hasAssignments: assignments.length > 0,
    hasCompletedDeliveries: completedDeliveries.length > 0,
    hasProfile: driverProfile !== null,
    
    // Constants for comparison
    DRIVER_STATUS,
    ASSIGNMENT_STATUS,
  };
}