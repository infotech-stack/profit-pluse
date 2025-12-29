import { 
  FiUsers, 
  FiActivity,
  FiCheck,
  FiTruck,
  FiCheckCircle,
  FiXCircle,
  FiPackage,
  FiNavigation
} from 'react-icons/fi';
import { BsCardChecklist } from 'react-icons/bs';

export const DRIVER_STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' }
] as const;

export const DRIVER_STATS_CONFIG = [
  {
    id: 'total-drivers',
    title: 'Total Drivers',
    getValue: (stats: any) => stats.total.toString(),
    icon: FiUsers,
    colors: { iconBg: 'bg-amber-100', icon: 'text-amber-600' }
  },
  {
    id: 'active-drivers',
    title: 'Active Drivers',
    getValue: (stats: any) => stats.active.toString(),
    icon: FiActivity,
    colors: { iconBg: 'bg-emerald-100', icon: 'text-emerald-600' }
  },
  {
    id: 'inactive-drivers',
    title: 'Inactive',
    getValue: (stats: any) => stats.inactive.toString(),
    icon: BsCardChecklist,
    colors: { iconBg: 'bg-slate-100', icon: 'text-slate-600' }
  }
] as const;

export const TABLE_HEADERS = [
  { key: 'driver', label: 'Driver' },
  { key: 'contact', label: 'Contact' },
  { key: 'vehicle', label: 'Vehicle' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions' }
] as const;

// Driver Status Constants
export const DRIVER_STATUS = {
  ACTIVE: 'active',
  OFFLINE: 'offline',
  ON_BREAK: 'on_break',
} as const;

// Assignment Status Constants
export const ASSIGNMENT_STATUS = {
  assigned: 'assigned',
  accepted: 'accepted',
  rejected: 'rejected',
  picked_up: 'picked_up',
  out_for_delivery: 'out_for_delivery',
  delivered: 'delivered',
  cancelled: 'cancelled',
  failed: 'failed',
} as const;

// Status Display Configuration
export const STATUS_COLORS: Record<string, string> = {
  [ASSIGNMENT_STATUS.assigned]: 'bg-blue-100 text-blue-800',
  [ASSIGNMENT_STATUS.accepted]: 'bg-yellow-100 text-yellow-800',
  [ASSIGNMENT_STATUS.picked_up]: 'bg-purple-100 text-purple-800',
  [ASSIGNMENT_STATUS.out_for_delivery]: 'bg-indigo-100 text-indigo-800',
  [ASSIGNMENT_STATUS.delivered]: 'bg-green-100 text-green-800',
  [ASSIGNMENT_STATUS.failed]: 'bg-red-100 text-red-800',
  [ASSIGNMENT_STATUS.cancelled]: 'bg-gray-100 text-gray-800',
  [ASSIGNMENT_STATUS.rejected]: 'bg-red-100 text-red-800',
};

export const STATUS_ICONS: Record<string, React.ElementType> = {
  [ASSIGNMENT_STATUS.assigned]: FiPackage,
  [ASSIGNMENT_STATUS.accepted]: FiCheck,
  [ASSIGNMENT_STATUS.picked_up]: FiTruck,
  [ASSIGNMENT_STATUS.out_for_delivery]: FiNavigation,
  [ASSIGNMENT_STATUS.delivered]: FiCheckCircle,
  [ASSIGNMENT_STATUS.failed]: FiXCircle,
  [ASSIGNMENT_STATUS.cancelled]: FiXCircle,
  [ASSIGNMENT_STATUS.rejected]: FiXCircle,
};

// Action Buttons Configuration
export const ACTION_BUTTONS_CONFIG: Record<string, Array<{label: string; status: string; color: string}>> = {
  [ASSIGNMENT_STATUS.assigned]: [
    { label: 'Accept', status: ASSIGNMENT_STATUS.accepted, color: 'bg-green-600 hover:bg-green-700' },
    { label: 'Reject', status: ASSIGNMENT_STATUS.rejected, color: 'bg-red-600 hover:bg-red-700' },
  ],
  [ASSIGNMENT_STATUS.accepted]: [
    { label: 'Pick Up', status: ASSIGNMENT_STATUS.picked_up, color: 'bg-blue-600 hover:bg-blue-700' },
  ],
  [ASSIGNMENT_STATUS.picked_up]: [
    { label: 'Start Delivery', status: ASSIGNMENT_STATUS.out_for_delivery, color: 'bg-indigo-600 hover:bg-indigo-700' },
  ],
  [ASSIGNMENT_STATUS.out_for_delivery]: [
    { label: 'Delivered', status: ASSIGNMENT_STATUS.delivered, color: 'bg-green-600 hover:bg-green-700' },
    { label: 'Failed', status: ASSIGNMENT_STATUS.failed, color: 'bg-red-600 hover:bg-red-700' },
  ],
};

// Helper function to get assignment status key from value
export const getAssignmentStatusKey = (status: string): string => {
  const entry = Object.entries(ASSIGNMENT_STATUS).find(([_, value]) => value === status);
  return entry ? entry[0] : 'assigned';
};