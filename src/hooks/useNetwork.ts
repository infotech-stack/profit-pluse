import { useState, useEffect, useCallback } from 'react';
import { Member, NetworkStats, ViewMode, Network } from '@/src/types/network';

export function useNetwork() {
  const [networks, setNetworks] = useState<Network[]>([]);
  const [allMembers, setAllMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('tree');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string>('');
  const [stats, setStats] = useState<NetworkStats>({
    totalNetworks: 0,
    totalMembers: 0,
    leftLegTotal: 0,
    rightLegTotal: 0,
    directReferrals: 0,
    totalBusinessValue: 0,
    totalCommissionValue: 0
  });

  const calculateStats = useCallback((networks: Network[], members: Member[]): NetworkStats => {
    // Calculate totals from networks data
    let totalMembers = 0;
    let leftLegTotal = 0;
    let rightLegTotal = 0;
    let directReferrals = 0;
    let totalBusinessValue = 0;
    let totalCommissionValue = 0;

    networks.forEach(network => {
      // Use summary from network if available
      if (network.summary) {
        totalMembers += network.summary.total_members || 0;
        totalBusinessValue += network.summary.total_team_bv || 0;
      } else {
        // Fallback to counting members
        totalMembers += network.members?.length || 0;
        totalBusinessValue += network.members?.reduce((sum, member) => 
          sum + (member.stats?.team_bv || 0), 0) || 0;
      }

      // Calculate leg totals from members
      if (network.members) {
        leftLegTotal += network.members.filter(m => m.position === 'left').length;
        rightLegTotal += network.members.filter(m => m.position === 'right').length;
        
        // Direct referrals (excluding root user)
        directReferrals += network.members
          .filter(m => m.level === 1) // Direct referrals are at level 1
          .length;
          
        // Total commission value
        totalCommissionValue += network.members.reduce((sum, member) => 
          sum + (member.stats?.total_earnings || 0), 0);
      }
    });

    return {
      totalNetworks: networks.length,
      totalMembers,
      leftLegTotal,
      rightLegTotal,
      directReferrals,
      totalBusinessValue,
      totalCommissionValue
    };
  }, []);

  const fetchNetworkData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await fetch('/api/referral/get-tree', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_admin: true }),
      });

      if (response.ok) {
        const data = await response.json();
        
        if (data.success && data.networks && Array.isArray(data.networks)) {
          // Process networks data
          const processedNetworks: Network[] = data.networks.map((network: any) => ({
            root_parent_id: network.root_parent_id,
            root_parent_name: network.root_parent_name,
            root_parent_email: network.root_parent_email,
            members: network.members.map((member: any) => ({
              id: member.id,
              user_id: member.user_id,
              parent_id: member.parent_id,
              parent_name: member.parent_name,
              position: member.position,
              created_at: member.created_at,
              name: member.name,
              email: member.email,
              phone: member.phone,
              role: member.role,
              level: member.level,
              isRootUser: member.isRootUser,
              stats: {
                user_id: member.stats.user_id,
                personal_bv: member.stats.personal_bv,
                personal_cv: member.stats.personal_cv,
                team_bv: member.stats.team_bv,
                left_team_bv: member.stats.left_team_bv,
                right_team_bv: member.stats.right_team_bv,
                direct_referrals: member.stats.direct_referrals,
                team_size: member.stats.team_size,
                medal_level: member.stats.medal_level,
                medal_color: member.stats.medal_color,
                leg_completion_bonus: member.stats.leg_completion_bonus,
                total_earnings: member.stats.total_earnings,
                binary_income: member.stats.binary_income
              },
              // Derived properties
              business_value: member.stats.team_bv,
              commission_value: member.stats.total_earnings,
              isDirect: member.level === 1
            })),
            summary: {
              total_members: network.summary?.total_members || network.members?.length || 0,
              total_team_bv: network.summary?.total_team_bv || 0,
              total_earnings: network.summary?.total_earnings || 0,
              binary_income: network.summary?.binary_income || 0
            }
          }));

          // Flatten all members from all networks
          const allProcessedMembers: Member[] = processedNetworks.flatMap(network => network.members);

          setNetworks(processedNetworks);
          setAllMembers(allProcessedMembers);
          setStats(calculateStats(processedNetworks, allProcessedMembers));
        } else {
          setError('Invalid response format from server');
        }
      } else {
        const errorText = await response.text();
        setError(`Failed to load network data: ${response.status} ${errorText}`);
      }
    } catch (err) {
      setError('An unexpected error occurred while loading network data');
      console.error('Network data fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [calculateStats]);

  useEffect(() => {
    fetchNetworkData();
  }, [fetchNetworkData]);

  const filteredNetworks = networks.filter(network => 
    network.root_parent_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    network.root_parent_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    network.members.some(member => 
      member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.email.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const filteredMembers = allMembers.filter(member =>
    member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (member.parent_name && member.parent_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return {
    // State
    networks,
    allMembers,
    loading,
    viewMode,
    searchTerm,
    error,
    stats,
    
    // Computed
    filteredNetworks,
    filteredMembers,
    
    // Actions
    setViewMode,
    setSearchTerm,
    fetchNetworkData,
  };
}