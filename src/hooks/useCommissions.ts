// src/hooks/useCommissions.ts
import { useState, useCallback, useMemo, useEffect } from 'react'; // Add useEffect
import { useRouter } from 'next/navigation';
import { Commission, CommissionsResponse, MemberWithCommissions, Summary } from '@/src/types/commission';
import { apiClient, ApiError } from '@/src/lib/api-client';
import { getCommissionAmount, getMemberDisplayName } from '../lib/utils/commissionUtils';
import { useDateRangeFilter } from './useDateRangeFilter';
import { useAuth } from '@/src/lib/auth-context'; // Add this import

export function useCommissions() {
  const router = useRouter();
  const { isAuthenticated, userRole } = useAuth(); // Add auth check
  const dateRangeFilter = useDateRangeFilter();
  
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [members, setMembers] = useState<MemberWithCommissions[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null); // Add error state
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedMembers, setExpandedMembers] = useState<Set<string>>(new Set());
  const [sortConfig, setSortConfig] = useState<{
    key: 'name' | 'amount' | 'orders' | 'date';
    direction: 'asc' | 'desc';
  }>({ key: 'amount', direction: 'desc' });
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid' | 'cancelled'>('all');

  const fetchCommissions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if user is admin
      if (userRole !== 'admin') {
        router.push('/dashboard');
        return;
      }

      const data = await apiClient.get<CommissionsResponse>('/api/admin/commissions');
      
      if (data.success) {
        setCommissions(data.commissions || []);
        setSummary(data.summary);
        processMembersData(data.commissions || []);
      } else {
        setError('Failed to fetch commissions data');
      }
    } catch (error) {
      console.error('Error fetching commissions:', error);
      setError(error instanceof Error ? error.message : 'An error occurred');
      
      if (error instanceof ApiError && error.statusCode === 401) {
        router.push('/login');
      }
    } finally {
      setLoading(false);
    }
  }, [router, userRole]);

  const processMembersData = useCallback((commissionsData: Commission[]) => {
    const memberMap = new Map<string, MemberWithCommissions>();
    
    commissionsData.forEach((commission) => {
      const memberId = commission.member_id || commission.userId;
      
      if (!memberMap.has(memberId)) {
        memberMap.set(memberId, {
          id: memberId,
          email: commission.members?.email || '',
          full_name: commission.members?.full_name,
          phone: commission.members?.phone,
          commissions: [],
          totalCommissionAmount: 0,
          totalOrders: 0,
          commissionStatuses: { pending: 0, paid: 0, cancelled: 0 },
          lastCommissionDate: commission.created_at || commission.calculationDate,
        });
      }
      
      const member = memberMap.get(memberId)!;
      member.commissions.push(commission);
      member.totalCommissionAmount += getCommissionAmount(commission);
      member.totalOrders += commission.order_id ? 1 : 0;
      
      const status = commission.status as keyof typeof member.commissionStatuses;
      if (status in member.commissionStatuses) {
        member.commissionStatuses[status]++;
      }
    });
    
    setMembers(Array.from(memberMap.values()));
  }, []);

  const filterCommissions = useCallback((memberCommissions: Commission[]) => {
    return memberCommissions.filter(commission => {
      if (statusFilter !== 'all' && commission.status !== statusFilter) return false;
      return dateRangeFilter.isDateInRange(commission.created_at || commission.calculationDate);
    });
  }, [statusFilter, dateRangeFilter.isDateInRange]);

  const filteredMembers = useMemo(() => {
    return members
      .filter(member => {
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          return (
            member.email.toLowerCase().includes(query) ||
            member.full_name?.toLowerCase().includes(query) ||
            member.phone?.includes(query)
          );
        }
        return filterCommissions(member.commissions).length > 0;
      })
      .sort((a, b) => {
        const direction = sortConfig.direction === 'asc' ? 1 : -1;
        
        switch (sortConfig.key) {
          case 'name':
            return direction * (getMemberDisplayName(a).localeCompare(getMemberDisplayName(b)));
          case 'amount':
            return direction * (b.totalCommissionAmount - a.totalCommissionAmount);
          case 'orders':
            return direction * (b.totalOrders - a.totalOrders);
          case 'date':
            const dateA = new Date(a.lastCommissionDate || 0).getTime();
            const dateB = new Date(b.lastCommissionDate || 0).getTime();
            return direction * (dateB - dateA);
          default:
            return 0;
        }
      });
  }, [members, searchQuery, sortConfig, filterCommissions]);

  const totalFilteredAmount = useMemo(() => {
    return filteredMembers.reduce((total, member) => {
      return total + filterCommissions(member.commissions).reduce((sum, commission) => {
        return sum + getCommissionAmount(commission);
      }, 0);
    }, 0);
  }, [filteredMembers, filterCommissions]);

  const handleSort = (key: typeof sortConfig.key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'desc' ? 'asc' : 'desc',
    }));
  };

  const toggleMemberExpand = (memberId: string) => {
    setExpandedMembers(prev => {
      const next = new Set(prev);
      next.has(memberId) ? next.delete(memberId) : next.add(memberId);
      return next;
    });
  };

  // Add useEffect to fetch commissions on mount
  useEffect(() => {
    if (isAuthenticated) {
      fetchCommissions();
    }
  }, [isAuthenticated, fetchCommissions]);

  return {
    // State
    commissions,
    members,
    summary,
    loading,
    error, // Add error to return
    searchQuery,
    setSearchQuery,
    expandedMembers,
    sortConfig,
    statusFilter,
    setStatusFilter,
    dateRangeFilter,
    
    // Computed
    filteredMembers,
    totalFilteredAmount,
    filterCommissions,
    
    // Actions
    fetchCommissions,
    handleSort,
    toggleMemberExpand,
  };
}