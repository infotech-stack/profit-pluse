// src/lib/utils/commissionUtils.ts - Commission-specific utilities
import { formatDate, formatCurrency } from './index';
import { Commission, MemberWithCommissions } from '@/src/types/commission';

export { formatDate, formatCurrency }; // Re-export from shared utils

export const getCommissionAmount = (commission: Commission): number => {
  return commission.commission_amount ?? commission.amount ?? 0;
};

export const getCommissionTypeLabel = (type?: string): string => {
  if (!type) return 'Direct';
  
  return type
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export const getMemberDisplayName = (member: MemberWithCommissions): string => {
  return member.full_name || member.email.split('@')[0] || 'Unnamed Member';
};

