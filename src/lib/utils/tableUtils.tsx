import { MemberWithCommissions } from '@/src/types/commission';
import { FaSort, FaSortAmountUp, FaSortAmountDown } from 'react-icons/fa';

export const renderSortIcon = (currentKey: string, sortKey: string, direction: 'asc' | 'desc') => {
  if (currentKey !== sortKey) return <FaSort className="h-4 w-4 text-gray-400" />;
  return direction === 'asc' 
    ? <FaSortAmountUp className="h-4 w-4 text-emerald-600" />
    : <FaSortAmountDown className="h-4 w-4 text-emerald-600" />;
};

export const calculateTableTotals = (members: MemberWithCommissions[], filterCommissions: Function) => {
  const totalMembers = members.length;
  const totalCommissions = members.reduce((sum, member) => 
    sum + filterCommissions(member.commissions).length, 0
  );
  const totalAmount = members.reduce((total, member) => {
    return total + filterCommissions(member.commissions).reduce((sum: any, commission: { commission_amount: any; amount: any; }) => {
      return sum + (commission.commission_amount ?? commission.amount ?? 0);
    }, 0);
  }, 0);

  return { totalMembers, totalCommissions, totalAmount };
};