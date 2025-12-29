'use client';

import React, { useEffect, useState } from "react";
import { useAuth } from "@/src/lib/auth-context";
import { 
  FiUsers, 
  FiUserPlus, 
  FiShare2, 
  FiTrendingUp, 
  FiLayers, 
  FiTarget,
  FiUser,
  FiGrid,
  FiList,
  FiAward,
  FiCopy,
  FiCheck,
  FiChevronRight,
  FiDollarSign,
  FiStar,
  FiBox,
  FiChevronDown
} from "react-icons/fi";

type DownlineMember = {
  user_id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  position: string;
  level: number;
  isDirect: boolean;
  stats: {
    personal_bv: number;
    team_bv: number;
    left_team_bv: number;
    right_team_bv: number;
    direct_referrals: number;
    team_size: number;
    medal_level: string;
  };
};

type NetworkStats = {
  personal_bv: number;
  personal_cv: number;
  team_bv: number;
  left_team_bv: number;
  right_team_bv: number;
  direct_referrals: number;
  team_size: number;
  medal_level: string;
  medal_color: string;
  total_earnings: number;
  binary_income: number;
};

export default function NetworkPage() {
  const { user } = useAuth();
  const [networkData, setNetworkData] = useState<{
    root_parent_name: string;
    root_parent_email: string;
    total_members: number;
    downline: DownlineMember[];
    current_user: {
      name: string;
      email: string;
      stats: NetworkStats;
    };
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'tree' | 'list'>('tree');
  const [showCopyAlert, setShowCopyAlert] = useState(false);
  const [expandedLevels, setExpandedLevels] = useState<Set<number>>(new Set([1]));

  useEffect(() => {
    if (!user) return;

    async function loadNetworkData() {
      setLoading(true);
      try {
        const response = await fetch("/api/referral/get-tree", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: user?.id }),
        });
        
        const data = await response.json();
        if (data.success) {
          setNetworkData({
            root_parent_name: data.network_info.root_parent_name,
            root_parent_email: data.network_info.root_parent_email,
            total_members: data.network_info.total_members,
            downline: data.downline || [],
            current_user: data.current_user
          });
        }
      } catch (error) {
        console.error("Failed to load network data:", error);
      } finally {
        setLoading(false);
      }
    }

    loadNetworkData();
  }, [user]);

  const handleInvite = async () => {
    if (!user || !networkData) return;
    
    const directDownlineCount = networkData.downline.filter(member => 
      member.level === 1 && member.isDirect
    ).length;
    
    if (directDownlineCount >= 2) {
      alert("You have reached the maximum limit of 2 direct downline members.");
      return;
    }
    
    const inviteLink = `${window.location.origin}/auth/signup?ref=${user.id}`;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setShowCopyAlert(true);
      setTimeout(() => setShowCopyAlert(false), 3000);
    } catch (err) {
      console.error('Failed to copy invite link:', err);
    }
  };

  const toggleLevel = (level: number) => {
    setExpandedLevels(prev => {
      const newSet = new Set(prev);
      if (newSet.has(level)) {
        newSet.delete(level);
      } else {
        newSet.add(level);
      }
      return newSet;
    });
  };

  const getDirectDownlineCount = () => {
    if (!networkData) return 0;
    return networkData.downline.filter(member => 
      member.level === 1 && member.isDirect
    ).length;
  };

  const canInvite = networkData ? getDirectDownlineCount() < 2 : false;

  const TreeView = () => {
    if (!networkData?.downline.length) return null;
    
    const maxLevel = Math.max(...networkData.downline.map(m => m.level), 1);

    return (
      <div className="relative">
        {/* Current User */}
        <div className="flex justify-center mb-10">
          <div className="relative">
            <div className="bg-linear-to-br from-white to-emerald-50 border border-emerald-200 rounded-2xl p-6 shadow-lg relative">
              <div className="absolute -top-2 -left-2 w-4 h-4 bg-emerald-500 rounded-full"></div>
              <div className="absolute -top-2 -right-2 w-4 h-4 bg-emerald-500 rounded-full"></div>
              <div className="absolute -bottom-2 -left-2 w-4 h-4 bg-emerald-500 rounded-full"></div>
              <div className="absolute -bottom-2 -right-2 w-4 h-4 bg-emerald-500 rounded-full"></div>
              
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <div className="w-14 h-14 bg-linear-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center border-4 border-white shadow-lg">
                    <FiUser className="w-6 h-6 text-white" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-700 rounded-full flex items-center justify-center border-2 border-white">
                    <FiStar className="w-2.5 h-2.5 text-white" />
                  </div>
                </div>
                
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-gray-900">{networkData.current_user.name}</h3>
                  <p className="text-sm text-gray-600 mb-3">Network Leader</p>
                  
                  <div className="flex space-x-3">
                    <div className="bg-emerald-50 px-3 py-1.5 rounded-lg">
                      <div className="text-xs text-gray-600">Direct</div>
                      <div className="font-bold text-emerald-700">{getDirectDownlineCount()}/2</div>
                    </div>
                    <div className="bg-blue-50 px-3 py-1.5 rounded-lg">
                      <div className="text-xs text-gray-600">Total</div>
                      <div className="font-bold text-blue-700">{networkData.current_user.stats.team_size}</div>
                    </div>
                    <div className="bg-amber-50 px-3 py-1.5 rounded-lg">
                      <div className="text-xs text-gray-600">Medal</div>
                      <div className="font-bold text-amber-700">{networkData.current_user.stats.medal_level}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Connection lines */}
            {getDirectDownlineCount() > 0 && (
              <div className="absolute -bottom-5 left-1/2 transform -translate-x-1/2">
                <div className="w-0.5 h-5 bg-linear-to-b from-emerald-400 to-transparent"></div>
              </div>
            )}
          </div>
        </div>

        {/* Downline Levels */}
        <div className="space-y-6">
          {[1, 2, 3, 4, 5].slice(0, maxLevel).map(level => {
            const levelMembers = networkData.downline.filter(m => m.level === level);
            if (levelMembers.length === 0) return null;

            const isExpanded = expandedLevels.has(level);
            const nextLevelMembers = networkData.downline.filter(m => m.level === level + 1);
            const hasChildren = nextLevelMembers.length > 0;

            return (
              <div key={level} className="relative">
                {/* Level Header */}
                <div className="flex justify-center mb-4">
                  <div className="relative">
                    <button
                      onClick={() => toggleLevel(level)}
                      className="group flex items-center space-x-3 px-5 py-3 bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        level === 1 ? 'bg-linear-to-br from-emerald-500 to-emerald-600' :
                        level === 2 ? 'bg-linear-to-br from-blue-500 to-blue-600' :
                        level === 3 ? 'bg-linear-to-br from-purple-500 to-purple-600' :
                        'bg-linear-to-br from-gray-500 to-gray-600'
                      }`}>
                        <span className="text-white font-bold text-sm">{level}</span>
                      </div>
                      <div className="text-left">
                        <div className="font-semibold text-gray-900">Level {level}</div>
                        <div className="text-xs text-gray-500">{levelMembers.length} members</div>
                      </div>
                      {hasChildren && (
                        <FiChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Members */}
                {isExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 px-2">
                    {levelMembers.map((member, index) => (
                      <div key={member.user_id} className="relative">
                        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-md transition-all duration-200 hover:border-emerald-300">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center space-x-3">
                              <div className={`relative ${member.isDirect ? 'text-emerald-600' : 'text-blue-600'}`}>
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                  member.isDirect ? 'bg-emerald-100' : 'bg-blue-100'
                                }`}>
                                  <FiUser className="w-5 h-5" />
                                </div>
                              </div>
                              <div>
                                <div className="font-semibold text-gray-900 text-sm">{member.name}</div>
                                <div className="flex items-center space-x-2 mt-1">
                                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                                    member.isDirect 
                                      ? 'bg-emerald-100 text-emerald-700' 
                                      : 'bg-blue-100 text-blue-700'
                                  }`}>
                                    {member.isDirect ? 'Direct' : 'Indirect'}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className={`text-xs font-semibold px-2 py-1 rounded ${
                              member.position === 'Left' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {member.position}
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-gray-50 p-2 rounded">
                              <div className="text-gray-600">Personal BV</div>
                              <div className="font-bold text-gray-900">{member.stats.personal_bv}</div>
                            </div>
                            <div className="bg-gray-50 p-2 rounded">
                              <div className="text-gray-600">Team BV</div>
                              <div className="font-bold text-gray-900">{member.stats.team_bv}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const ListView = () => (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left p-4 text-sm font-semibold text-gray-700">Member</th>
              <th className="text-left p-4 text-sm font-semibold text-gray-700">Level</th>
              <th className="text-left p-4 text-sm font-semibold text-gray-700">Type</th>
              <th className="text-left p-4 text-sm font-semibold text-gray-700">Personal BV</th>
              <th className="text-left p-4 text-sm font-semibold text-gray-700">Team BV</th>
              <th className="text-left p-4 text-sm font-semibold text-gray-700">Position</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {networkData?.downline.map((member) => (
              <tr key={member.user_id} className="hover:bg-gray-50 transition-colors duration-150">
                <td className="p-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      member.isDirect ? 'bg-emerald-100' : 'bg-blue-100'
                    }`}>
                      <FiUser className={`w-4 h-4 ${member.isDirect ? 'text-emerald-600' : 'text-blue-600'}`} />
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{member.name}</div>
                      <div className="text-xs text-gray-500 truncate max-w-[150px]">{member.email}</div>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                    {member.level}
                  </span>
                </td>
                <td className="p-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    member.isDirect 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {member.isDirect ? 'Direct' : 'Indirect'}
                  </span>
                </td>
                <td className="p-4 font-semibold text-gray-900">{member.stats.personal_bv}</td>
                <td className="p-4 font-semibold text-gray-900">{member.stats.team_bv}</td>
                <td className="p-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    member.position === 'Left' 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {member.position}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="w-20 h-20 bg-linear-to-br from-emerald-100 to-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <FiUsers className="w-10 h-10 text-emerald-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">My Network</h2>
            <p className="text-gray-600 mb-6">
              Please sign in to access your network dashboard
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Alert */}
      {showCopyAlert && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right">
          <div className="bg-emerald-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2">
            <FiCheck className="w-5 h-5" />
            <span>Invite link copied!</span>
          </div>
        </div>
      )}

      <div className="container mx-auto ">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Network Dashboard</h1>
              <p className="text-gray-600 mt-2">Manage your team and track performance</p>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setActiveTab('tree')}
                className={`px-4 py-2 rounded-lg transition-colors duration-200 ${
                  activeTab === 'tree' 
                    ? 'bg-emerald-500 text-white' 
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Tree View
              </button>
              <button
                onClick={() => setActiveTab('list')}
                className={`px-4 py-2 rounded-lg transition-colors duration-200 ${
                  activeTab === 'list' 
                    ? 'bg-emerald-500 text-white' 
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                List View
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-linear-to-br from-white to-emerald-50 rounded-xl border border-emerald-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Personal BV</p>
                <p className="text-2xl font-bold text-gray-900">
                  {networkData?.current_user.stats.personal_bv || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                <FiTrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>

          <div className="bg-linear-to-br from-white to-blue-50 rounded-xl border border-blue-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Team BV</p>
                <p className="text-2xl font-bold text-gray-900">
                  {networkData?.current_user.stats.team_bv || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <FiUsers className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-linear-to-br from-white to-amber-50 rounded-xl border border-amber-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Direct Members</p>
                <p className="text-2xl font-bold text-gray-900">
                  {networkData ? `${getDirectDownlineCount()}/2` : '0/2'}
                </p>
              </div>
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                <FiUserPlus className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>

          <div className="bg-linear-to-br from-white to-purple-50 rounded-xl border border-purple-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Team</p>
                <p className="text-2xl font-bold text-gray-900">
                  {networkData?.current_user.stats.team_size || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <FiLayers className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Invite Card */}
        <div className="mb-8">
          <div className="bg-linear-to-r from-emerald-50 to-blue-50 rounded-2xl border border-emerald-200 p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <FiShare2 className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Invite Team Members</h3>
                    <p className="text-gray-600 text-sm">
                      {canInvite 
                        ? `You can invite ${2 - getDirectDownlineCount()} more direct member(s)`
                        : "You've reached the maximum direct members"}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-6">
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${canInvite ? 'bg-emerald-500' : 'bg-gray-400'}`}></div>
                    <span className="text-sm text-gray-600">Status: {canInvite ? 'Active' : 'Limit Reached'}</span>
                  </div>
                  <div className="hidden md:block w-px h-6 bg-gray-300"></div>
                  <div className="text-sm text-gray-600">
                    Direct Members: <span className="font-semibold">{getDirectDownlineCount()}/2</span>
                  </div>
                </div>
              </div>
              
              <button
                onClick={handleInvite}
                disabled={!canInvite}
                className={`px-6 py-3 rounded-lg font-semibold flex items-center space-x-2 transition-all duration-200 ${
                  canInvite
                    ? 'bg-linear-to-r from-emerald-500 to-emerald-600 text-white hover:shadow-lg hover:scale-105 active:scale-95'
                    : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                }`}
              >
                <FiCopy className="w-4 h-4" />
                <span>{canInvite ? 'Copy Invite Link' : 'Limit Reached'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Network Content */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Team Network</h2>
                <p className="text-gray-600 text-sm mt-1">
                  {networkData?.downline.length || 0} total members in your network
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <div className="text-sm text-gray-600">View:</div>
                <div className="flex bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setActiveTab('tree')}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                      activeTab === 'tree' 
                        ? 'bg-white text-gray-900 shadow-sm' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Tree
                  </button>
                  <button
                    onClick={() => setActiveTab('list')}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                      activeTab === 'list' 
                        ? 'bg-white text-gray-900 shadow-sm' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    List
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6">
            {/* Loading */}
            {loading && (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-gray-600">Loading network data...</p>
              </div>
            )}

            {/* Empty State */}
            {!loading && (!networkData?.downline || networkData.downline.length === 0) && (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-linear-to-br from-gray-100 to-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FiUsers className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Team Members Yet</h3>
                <p className="text-gray-500 max-w-md mx-auto mb-6">
                  Start building your network by inviting members using your unique invite link.
                </p>
                <button
                  onClick={handleInvite}
                  disabled={!canInvite}
                  className={`px-5 py-2.5 rounded-lg font-medium ${
                    canInvite
                      ? 'bg-linear-to-r from-emerald-500 to-emerald-600 text-white hover:shadow-md'
                      : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  Invite Members
                </button>
              </div>
            )}

            {/* Network Data */}
            {!loading && networkData?.downline && networkData.downline.length > 0 && (
              <div className="overflow-x-auto">
                <div className="min-w-[320px]">
                  {activeTab === 'tree' ? <TreeView /> : <ListView />}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}