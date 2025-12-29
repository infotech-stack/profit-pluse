// src/lib/utils/orderUtils.ts - Order-specific utilities
import { formatDate, formatCurrency } from './index';

export { formatCurrency, formatDate }; // Re-export from shared utils

export const getStatusConfig = (status: string) => {
  const statusConfigs = {
    confirmed: { 
      color: 'bg-green-50 text-green-700 border-green-100',
      icon: 'CheckCircle'
    },
    pending: { 
      color: 'bg-yellow-50 text-yellow-700 border-yellow-100',
      icon: 'Clock'
    },
    shipped: { 
      color: 'bg-blue-50 text-blue-700 border-blue-100',
      icon: 'Truck'
    },
    delivered: { 
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      icon: 'CheckCircle'
    },
    cancelled: { 
      color: 'bg-red-50 text-red-700 border-red-100',
      icon: 'XCircle'
    }
  };

  return statusConfigs[status as keyof typeof statusConfigs] || statusConfigs.pending;
};

// export const getDeliveryMethodConfig = (method: string | null | undefined) => {
//   if (!method) {
//     return { color: 'border-gray-200 text-gray-500', icon: 'Truck', label: 'Not Selected' };
//   }
  
//   const configs = {
//     courier: { color: 'border-blue-200 bg-blue-50 text-blue-700', icon: 'Truck', label: 'Courier Partner' },
//     own_driver: { color: 'border-emerald-200 bg-emerald-50 text-emerald-700', icon: 'Bike', label: 'Own Driver' }
//   };
  
//   return configs[method as keyof typeof configs] || configs.courier;
// };
// In your orderUtils.ts
// In your orderUtils.ts
export function getDeliveryMethodConfig(value: string | null | undefined) {
  if (!value) {
    return {
      label: 'Courier Partner',
      color: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: 'Truck'
    };
  }

  // Check if it's an own_driver with assignment
  if (value.startsWith('own_driver:')) {
    const parts = value.split(':');
    const driverName = parts[2] || 'Driver';
    return {
      label: `Own Driver: ${driverName}`,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: 'Truck'
    };
  }

  switch (value) {
    case 'courier':
      return {
        label: 'Courier Partner',
        color: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: 'Truck'
      };
    case 'own_driver':
      return {
        label: 'Own Driver',
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: 'Truck'
      };
    case 'pickup':
      return {
        label: 'Customer Pickup',
        color: 'bg-purple-50 text-purple-700 border-purple-200',
        icon: 'Store'
      };
    default:
      return {
        label: value,
        color: 'bg-gray-50 text-gray-700 border-gray-200',
        icon: 'Truck'
      };
  }
}