//constants/commissionContants.ts
//admin

import {  Summary } from '@/src/types/commission';
import {  FaClock, FaCheckCircle, FaUser, FaRupeeSign, FaTimesCircle } from 'react-icons/fa';
import { formatCurrency } from '../utils/commissionUtils';

export const STATUS_OPTIONS = [
  { value: 'all', label: 'All Status', color: 'bg-slate-200 text-slate-700' },
  { value: 'pending', label: 'Pending', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { value: 'paid', label: 'Paid', color: 'bg-green-100 text-green-800 border-green-200' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800 border-red-200' },
] as const;

export const DATE_RANGE_OPTIONS = [
  {value:'all',label:'All'},
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom Range' },
] as const;

// Simple color configurations - only icon background and icon color
export const SUMMARY_CARD_COLORS = {
  amber: {
    iconBg: 'bg-amber-100',
    icon: 'text-amber-600',
  },
  emerald: {
    iconBg: 'bg-emerald-100',
    icon: 'text-emerald-600',
  },
  green: {
    iconBg: 'bg-green-100',
    icon: 'text-green-600',
  },
  purple: {
    iconBg: 'bg-purple-100',
    icon: 'text-purple-600',
  },
  blue:{
    iconBg:'bg-blue-100',
    icon:'text-blue-600',
  }
} as const;

export const SUMMARY_CARDS_CONFIG = [
  {
    id: 'total-commission',
    title: 'Total Commission',
    icon: FaRupeeSign ,
    colors: SUMMARY_CARD_COLORS.amber,
    getValue: (summary: Summary | null) => formatCurrency(summary?.totalCommission ?? 0),
    getDetails: (summary: Summary | null) => `${summary?.totalCommission ?? 0} total commissions`,
  },
  {
    id: 'pending',
    title: 'Pending',
    icon: FaClock,
    colors: SUMMARY_CARD_COLORS.blue,
    getValue: (summary: Summary | null) => formatCurrency(summary?.pendingCommission ?? 0),
    getDetails: () => 'Awaiting processing',
  },
  {
    id: 'paid',
    title: 'Paid',
    icon: FaCheckCircle,
    colors: SUMMARY_CARD_COLORS.green,
    getValue: (summary: Summary | null) => formatCurrency(summary?.paidCommission ?? 0),
    getDetails: () => 'Processed successfully',
  },
  {
    id: 'members',
    title: 'Active Members',
    icon: FaUser,
    colors: SUMMARY_CARD_COLORS.purple,
    getValue: (summary: Summary | null) => (summary?.totalMembers ?? 0).toString(),
    getDetails: (summary: Summary | null) => `${summary?.totalOrders ?? 0} total orders`,
  },
] as const;


//member
//...remaining member 
//commissionconstants.ts
// commissionconstants.ts


// src/lib/constants/commissionConstants.ts

export const getStatusConfig = (status: string) => {
  switch (status) {
    case 'paid':
      return {
        color: 'text-emerald-600',
        bgColor: 'bg-emerald-50',
        borderColor: 'border-emerald-100',
        lightBg: 'from-emerald-50/50 to-white',
        gradient: 'from-emerald-400 to-emerald-600',
        icon: FaCheckCircle,
        label: 'Paid',
        badge: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
        message: 'Commission has been paid to your account'
      };
    case 'pending':
      return {
        color: 'text-amber-600',
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-100',
        lightBg: 'from-amber-50/50 to-white',
        gradient: 'from-amber-400 to-amber-600',
        icon: FaClock,
        label: 'Pending',
        badge: 'bg-amber-100 text-amber-800 border border-amber-200',
        message: 'Awaiting clearance in next payment cycle'
      };
    case 'cancelled':
      return {
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-100',
        lightBg: 'from-red-50/50 to-white',
        gradient: 'from-red-400 to-red-600',
        icon: FaTimesCircle,
        label: 'Cancelled',
        badge: 'bg-red-100 text-red-800 border border-red-200',
        message: 'Commission was cancelled'
      };
    default:
      return {
        color: 'text-gray-600',
        bgColor: 'bg-gray-50',
        borderColor: 'border-gray-100',
        lightBg: 'from-gray-50/50 to-white',
        gradient: 'from-gray-400 to-gray-600',
        icon: null,
        label: status,
        badge: 'bg-gray-100 text-gray-800 border border-gray-200',
        message: 'Status unknown'
      };
  }
};

export const MEMBER_SUMMARY_CARDS_CONFIG = [] as const;

