// src/lib/constants/orderConstants.ts

// React Icons imports
import { 
  FaShoppingBag,
  FaChartLine,
  FaClock,
  FaUsers,
  FaCheckCircle,
  FaTruck,
  FaTimesCircle,
  FaHashtag,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaBoxOpen,
  FaTag,
  FaLayerGroup,
  FaPrint,
  FaMapMarkerAlt,
  FaMotorcycle,
  FaBox,
  FaExternalLinkAlt,
  FaEllipsisV
} from 'react-icons/fa';

// --- General Order Statuses (Kept unchanged) ---

export const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'processing', label: 'Processing' },
  { value: 'ready_for_pickup', label: 'Ready for pickup' },
  { value: 'out_for_delivery', label: 'Out for delivery' },
  { value: 'assigned_to_drive', label: 'Assigned to drive' },
  { value: 'driver_accepted', label: 'Driver accepted' },
  { value: 'driver_rejected', label: 'Driver rejected' },
] as const;

export const DELIVERY_METHOD_OPTIONS = [
  { value: '', label: 'Choose Method' },
  { value: 'courier', label: 'Courier Partner' },
  { value: 'own_driver', label: 'Own Driver' },
] as const;

export const STATUS_ICONS = {
  confirmed: FaCheckCircle,
  pending: FaClock,
  shipped: FaTruck,
  delivered: FaCheckCircle,
  cancelled: FaTimesCircle
} as const;

export const DELIVERY_METHOD_ICONS = {
  courier: FaTruck,
  own_driver: FaMotorcycle,
  default: FaTruck
} as const;

export const ORDER_DETAIL_ICONS = {
  orderNumber: FaHashtag,
  customer: FaUser,
  email: FaEnvelope,
  phone: FaPhone,
  items: FaBoxOpen,
  sku: FaTag,
  category: FaLayerGroup,
  delivery: FaTruck
} as const;

export const ACTION_ICONS = {
  print: FaPrint,
  track: FaMapMarkerAlt,
  shipped: FaTruck,
  delivered: FaCheckCircle,
  external: FaExternalLinkAlt,
  more: FaEllipsisV,
  box: FaBox
} as const;

// --- Wonderful Status Option Design (Revised Vibrant Chips) ---
// Using Emerald (Success), Amber (Attention), Indigo (In Progress), and Rose (Danger)

// --- Wonderful Status Option Design (Revised Vibrant Chips) ---
// Using Emerald (Success), Amber (Attention), Indigo (In Progress), and Rose (Danger)

export const ORDER_STATUS_OPTIONS = [
  { value: 'all', label: 'All Status', color: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200' },
  { value: 'pending', label: 'Pending', color: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  { value: 'confirmed', label: 'Confirmed', color: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200' }, // Changed to blue
  { value: 'processing', label: 'Processing', color: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' },
  { value: 'shipped', label: 'Shipped', color: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200' },
  { value: 'out_for_delivery', label: 'Out for Delivery', color: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200' },
  { value: 'ready_for_pickup', label: 'Ready for Pickup', color: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
  { value: 'delivered', label: 'Delivered', color: 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300' }, // Keeping emerald for delivered
  { value: 'cancelled', label: 'Cancelled', color: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  { value: 'assigned_to_driver', label: 'Assigned to Driver', color: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200' },
  { value: 'driver_accepted', label: 'Driver Accepted', color: 'bg-lime-50 text-lime-700 ring-1 ring-lime-200' },
  { value: 'driver_rejected', label: 'Driver Rejected', color: 'bg-red-50 text-red-700 ring-1 ring-red-200' },
] as const;

// --- Wonderful Stats Card Design (Revised Colors) ---

export const STATS_CARD_COLORS = {
  // Total Orders (Neutral/Primary - Using Indigo for a professional look)
  primary: {
    bg: 'bg-white shadow-xl hover:shadow-2xl transition-all duration-300 rounded-xl border border-slate-50',
    iconBg: 'bg-indigo-50 ring-2 ring-indigo-100',
    icon: 'text-indigo-600',
    border: 'border-white',
  },
  // Revenue (Success - Matching the dominant Emerald accent)
  success: {
    bg: 'bg-white shadow-xl hover:shadow-2xl transition-all duration-300 rounded-xl border border-slate-50',
    iconBg: 'bg-emerald-50 ring-2 ring-emerald-100',
    icon: 'text-emerald-600',
    border: 'border-white',
  },
  // Pending Orders (Attention - Matching the Amber accent)
  warning: {
    bg: 'bg-white shadow-xl hover:shadow-2xl transition-all duration-300 rounded-xl border border-slate-50',
    iconBg: 'bg-pink-50 ring-2 ring-pink-100',
    icon: 'text-pink-600',
    border: 'border-white',
  },
  // Unique Customers (Secondary/Team - Using Teal)
  secondary: {
    bg: 'bg-white shadow-xl hover:shadow-2xl transition-all duration-300 rounded-xl border border-slate-50',
    iconBg: 'bg-slate-50 ring-2 ring-slate-200',
    icon: 'text-slate-600',
    border: 'border-white',
  },
} as const;

export const STATS_CARDS_CONFIG = [
  {
    id: 'total-orders',
    title: 'Total Orders',
    icon: FaShoppingBag,
    colors: STATS_CARD_COLORS.primary, // Mapped to Indigo
    getValue: (stats: any) => stats.totalOrders?.toString() || '0',
    getTrend: () => 12.5,
  },
  {
    id: 'revenue',
    title: 'Revenue',
    icon: FaChartLine,
    colors: STATS_CARD_COLORS.success, // Mapped to Emerald
    getValue: (stats: any) => {
      const formatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0
      });
      return formatter.format(stats.totalRevenue || 0);
    },
    getTrend: () => 8.3,
  },
  {
    id: 'pending-orders',
    title: 'Pending Orders',
    icon: FaClock,
    colors: STATS_CARD_COLORS.warning, // Mapped to Amber
    getValue: (stats: any) => stats.pendingOrders?.toString() || '0',
    getTrend: null,
  },
  {
    id: 'unique-customers',
    title: 'Unique Customers',
    icon: FaUsers,
    colors: STATS_CARD_COLORS.secondary, // Mapped to Teal
    getValue: (stats: any) => stats.uniqueCustomers?.toString() || '0',
    getTrend: () => 5.2,
  },
] as const;