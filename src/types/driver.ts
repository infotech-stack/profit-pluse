import { ASSIGNMENT_STATUS, DRIVER_STATUS } from "../lib/constants/driverConstants";

export interface Driver {
  pincode: string;
  postal_code: string;
  email: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
 
  country: string;
  last_delivery_time: any;
  active_orders_count: number;
  total_delivered_orders: number;
  total_failed_orders: number;
  total_assigned_orders: number;
  suspended_at: any;
  is_suspended: any;
  login_type: string;
  current_status: string;
  id: string;
  name: string;
  phone: string;
  password?: string;
  vehicle_type: string;
  vehicle_number: string;
  driver_license_no: string;
  profile_image?: string;
  license_image?: string;
  active_status: 'active' | 'inactive';
  working_status?: string;
  created_at?: string | any;
  updated_at?: string | any;
}

export type DriverStatus = 'active' | 'inactive' | 'all';

export interface DriverFormData {
  name: string;
  phone: string;
  password: string;
  vehicle_type: string;
  vehicle_number: string;
  driver_license_no: string;
}

export interface DriverStats {
  total: number;
  active: number;
  inactive: number;
}

// Driver Dashboard Types
export type Assignment = {
  updated_at: string;
  driver_accepted_at: any;
  delivery_time: string;
  id: string;
  status: string;
  assigned_at: string;
  notes: string | null;
  order: {
    total_items: number;
    order_items: boolean;
    id: string;
    order_number: string;
    total_amount: number;
    status: string;
    created_at: string;
    estimated_delivery_time: string | null;
    shipping_address_id: string;
  };
  address: {
    address_line1: string;
    address_line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  } | null;
  user: {
    phone: string;
    email?: string;
    full_name:string;
  } | null;
};

export type DashboardStats = {
  // on_time_deliveries: number;
  // total_assignments: number;
  total: number;
  delivered: number;
  pending: number;
  in_progress: number;
};

export type DriverProfile = {
  pincode: string;
  confirmpassword: string;
  password: string;
  id: string;
  name: string;
  phone: string;
  login_type: 'password' | 'otp';
  active_status: 'active' | 'inactive';
  vehicle_type: 'bike' | 'cycle' | 'van' | 'none';
  vehicle_number: string | null;
  driver_license_no: string | null;
  profile_image: string | null;
  license_image: string | null;
  role: string;
  created_at: string;
  address_line1:string;
  address_line2:string;
  city:string;
  state:string;
  postal_code:string;
  country:string;
  updated_at: string;
};

// API Response Types
export type ApiResponse<T = any> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
};

export type AssignmentsApiResponse = ApiResponse & {
  active_assignments: Assignment[];
  completed_deliveries: Assignment[];
  statistics: DashboardStats;
};

export type ProfileApiResponse = ApiResponse & {
  driver: DriverProfile;
};

export type StatusUpdateApiResponse = ApiResponse & {
  message?: string;
};

export type ImageUploadApiResponse = ApiResponse & {
  url: string;
};

// Hook Return Type
export type UseDriverDashboardReturn = {
  // Dashboard State
  assignments: Assignment[];
  completedDeliveries: Assignment[];
  stats: DashboardStats;
  driverStatus: string;
  loading: boolean;
  showNotification: boolean;
  newAssignment: Assignment | null;
  successRate: number;
  earnings: { totalEarnings: number; earningsToday: number };
  error: string | null;
  
  // Profile State
  driverProfile: DriverProfile | null;
  profileLoading: boolean;
  isEditingProfile: boolean;
  editForm: EditProfileForm;
  showPasswordFields: boolean;
  savingProfile: boolean;
  
  // Dashboard Actions
  setShowNotification: (show: boolean) => void;
  updateAssignmentStatus: (assignmentId: string, status: string, notes?: string) => Promise<void>;
  toggleDriverStatus: () => Promise<void>;
  handleLogout: () => void;
  fetchDashboardData: () => Promise<void>;
  
  // Profile Actions
  setIsEditingProfile: (editing: boolean) => void;
  setEditForm: React.Dispatch<React.SetStateAction<EditProfileForm>>;
  setShowPasswordFields: (show: boolean) => void;
  updateDriverProfile: () => Promise<void>;
  uploadImage: (type: 'profile' | 'license', file: File) => Promise<string | null>;
  fetchDriverProfile: () => Promise<void>;
  
  // Helper Functions
  getActionButtons: (assignment: Assignment) => Array<{label: string; status: string; color: string}>;
  getStatusColor: (status: string) => string;
  getStatusIcon: (status: string) => React.ElementType;
  getVehicleTypeLabel: (type: string) => string;
  formatTime: (dateString: string) => string;
  formatDate: (dateInput: string | Date | undefined, options?: { includeTime?: boolean; locale?: string }) => string;
  formatCurrency: (amount: number, currency?: string, minimumFractionDigits?: number, maximumFractionDigits?: number) => string;
  formatDriverDate: (dateString: string) => string;
  showNotificationMessage: (message: string, type: 'success' | 'error') => void;
  
  // Derived values
  hasAssignments: boolean;
  hasCompletedDeliveries: boolean;
  hasProfile: boolean;
  
  // Constants for comparison
  DRIVER_STATUS: typeof DRIVER_STATUS;
  ASSIGNMENT_STATUS: typeof ASSIGNMENT_STATUS;
};

export type EditProfileForm = {
  pincode: any;
  name: string;
  vehicle_number: string;
  driver_license_no: string;
  vehicle_type: 'bike' | 'cycle' | 'van' | 'none';
  password: string;
  confirmPassword: string;
  address_line1:string;
  address_line2:string;
  city:string;
  state:string;
  // postal_code:string;
  country:string;
};