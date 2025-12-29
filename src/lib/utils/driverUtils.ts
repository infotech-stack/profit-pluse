import { Assignment } from '@/src/types/driver';
import { 
  ASSIGNMENT_STATUS, 
  ACTION_BUTTONS_CONFIG, 
  STATUS_COLORS, 
  STATUS_ICONS,
  getAssignmentStatusKey 
} from '../constants/driverConstants';

// Assignment Helper Functions
export const getActionButtons = (assignment: Assignment) => {
  const statusKey = getAssignmentStatusKey(assignment.status);
  return ACTION_BUTTONS_CONFIG[statusKey] || [];
};

export const getStatusColor = (status: string) => {
  const statusKey = getAssignmentStatusKey(status);
  return STATUS_COLORS[statusKey] || 'bg-gray-100 text-gray-800';
};

export const getStatusIcon = (status: string) => {
  const statusKey = getAssignmentStatusKey(status);
  return STATUS_ICONS[statusKey];
};

// Vehicle Helper Functions
export const getVehicleTypeLabel = (type: string) => {
  switch (type) {
    case 'bike': return 'Bike/Scooter';
    case 'cycle': return 'Cycle';
    case 'van': return 'Van';
    case 'none': return 'None';
    default: return type;
  }
};

// Format Helper Functions
export const formatTime = (dateString: string) => {
  try {
    return new Date(dateString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'Invalid time';
  }
};

export const formatDriverDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Calculation Helper Functions
export const calculateEarnings = (assignments: Assignment[], completedDeliveries: Assignment[]) => {
  const today = new Date().toISOString().split('T')[0];
  const allDeliveries = [...assignments, ...completedDeliveries];
  
  const totalEarnings = allDeliveries
    .filter(a => a.status === ASSIGNMENT_STATUS.delivered)
    .reduce((sum, a) => sum + (a.order?.total_amount || 0), 0);
  
  const earningsToday = allDeliveries
    .filter(a => a.status === ASSIGNMENT_STATUS.delivered && a.assigned_at?.startsWith(today))
    .reduce((sum, a) => sum + (a.order?.total_amount || 0), 0);
  
  return { totalEarnings, earningsToday };
};

// Notification Helper
export const showNotificationMessage = (message: string, type: 'success' | 'error') => {
  // Remove existing notifications
  const existingNotifications = document.querySelectorAll('.driver-notification');
  existingNotifications.forEach(notification => notification.remove());

  const notification = document.createElement('div');
  notification.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg animate-slide-in driver-notification ${
    type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
  }`;
  notification.innerHTML = `
    <div class="flex items-center space-x-2">
      ${type === 'success' ? '<div class="h-5 w-5 flex items-center justify-center">✓</div>' : '<div class="h-5 w-5 flex items-center justify-center">!</div>'}
      <span class="font-medium">${message}</span>
    </div>
  `;
  document.body.appendChild(notification);
  setTimeout(() => notification.remove(), 3000);
};

// Location Helper
export const getCurrentLocation = (): Promise<{lat: number, lng: number}> => {
  return new Promise((resolve) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        () => resolve({ lat: 0, lng: 0 })
      );
    } else {
      resolve({ lat: 0, lng: 0 });
    }
  });
};