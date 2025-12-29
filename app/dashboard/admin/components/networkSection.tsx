// app/admin/components/networkSection.tsx - UPDATED
import { useState } from 'react';
import { FiChevronDown, FiCornerDownLeft, FiCornerDownRight, FiDollarSign, FiTrendingUp, FiAward, FiStar, FiUsers } from 'react-icons/fi';
import { Network } from '@/src/types/network';
import { PanZoomContainer } from './panZoomContainer';
import { BinaryTreeNode } from './binaryTreeNode';
import { FaCrown, FaMedal } from 'react-icons/fa';

interface NetworkSectionProps {
  network: Network;
}

export function NetworkSection({ network }: NetworkSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootUser = network.members.find(m => m.isRootUser) || network.members[0];
  
  // ✅ Get ACTUAL stats from API response
  const rootStats = rootUser?.stats;
  const networkSummary = network.summary;
  
  // Calculate counts from ACTUAL data
  const leftCount = network.members.filter(m => m.position === 'left').length;
  const rightCount = network.members.filter(m => m.position === 'right').length;
  
  // Format currency function
  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val || 0);
  
  // Get medal info with colors
  const getMedalColor = (medalName: string) => {
    switch (medalName) {
      case 'Bronze': return 'text-orange-700 bg-orange-100 border-orange-300';
      case 'Silver': return 'text-gray-600 bg-gray-100 border-gray-300';
      case 'Gold': return 'text-yellow-600 bg-yellow-100 border-yellow-300';
      case 'Platinum': return 'text-slate-700 bg-slate-100 border-slate-300';
      default: return 'text-slate-400 bg-slate-50 border-slate-200';
    }
  };
  
  // Get medal icon
  const getMedalIcon = (medalName: string) => {
    if (medalName === 'No Medal') return null;
    return <FaMedal className="w-4 h-4" />;
  };

  return (
    <div className={`
      bg-white rounded-2xl border transition-all duration-300 overflow-hidden shadow-xl
      ${isOpen ? 'border-emerald-500 ring-2 ring-emerald-500/10' : 'border-slate-200 hover:border-emerald-300'}
    `}>
      {/* Header Row */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="cursor-pointer p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6 group"
      >
        <div className="flex items-center gap-4">
          {/* Root User Info */}
          <div className="relative shrink-0">
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-white text-xl font-bold shadow-lg transition-colors
              ${isOpen ? 'bg-emerald-600 shadow-emerald-500/30' : 'bg-emerald-600 group-hover:bg-slate-900 shadow-slate-900/30'}
            `}>
              {network.root_parent_name?.charAt(0).toUpperCase()}
            </div>
            <div className="absolute -bottom-1 -right-1 bg-white p-1 rounded-full shadow-md">
              <FaCrown className="w-4 h-4 text-amber-500" />
            </div>
          </div>
          
          {/* User Details */}
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="font-bold text-slate-900 text-xl truncate">
                {network.root_parent_name}
              </h3>
              
              {/* ✅ Medal Badge */}
              {rootStats?.medal_level !== 'No Medal' && (
                <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${getMedalColor(rootStats?.medal_level || '')}`}>
                  {getMedalIcon(rootStats?.medal_level || '')}
                  {rootStats?.medal_level}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 font-medium truncate">{network.root_parent_email}</p>
            <p className="text-xs text-slate-400 mt-1">Network ID: {network.root_parent_id?.substring(0, 8)}...</p>
            
            {/* ✅ Quick Stats Row */}
            <div className="flex items-center gap-4 mt-3">
              <div className="flex items-center gap-1 text-xs text-slate-600">
                <FiUsers className="w-3 h-3" />
                <span>Team: <strong>{rootStats?.team_size || 0}</strong></span>
              </div>
              <div className="flex items-center gap-1 text-xs text-slate-600">
                <FiStar className="w-3 h-3" />
                <span>Direct: <strong>{rootStats?.direct_referrals || 0}</strong></span>
              </div>
              {rootStats?.binary_income > 0 && (
                <div className="flex items-center gap-1 text-xs text-green-600 font-medium">
                  <FiDollarSign className="w-3 h-3" />
                  <span>Binary: {formatCurrency(rootStats?.binary_income)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Stats Section */}
        <div className="flex items-center gap-8 pl-18 sm:pl-0">
          {/* Leg Counters with ACTUAL BV */}
          <div className="flex items-center gap-8">
            <LegStatSection 
              label="Left Leg" 
              count={leftCount} 
              bv={rootStats?.left_team_bv || 0}
              color="text-emerald-600" 
              icon={FiCornerDownLeft} 
            />
            <div className="w-px h-10 bg-slate-200 hidden sm:block"></div>
            <LegStatSection 
              label="Right Leg" 
              count={rightCount} 
              bv={rootStats?.right_team_bv || 0}
              color="text-amber-600" 
              icon={FiCornerDownRight} 
            />
          </div>

          {/* Financials (Hidden on small mobile) */}
          <div className="hidden sm:block text-right border-l border-slate-100 pl-8 min-w-[180px]">
            {/* ✅ Personal BV */}
            <div className="flex items-center justify-end gap-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">
              <FiTrendingUp className="w-3 h-3 text-blue-500" /> PERSONAL BV
            </div>
            <div className="text-lg font-bold text-slate-800">
              {rootStats?.personal_bv || 0} BV
            </div>
            
            {/* ✅ Team BV */}
            <div className="flex items-center justify-end gap-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider mt-3 mb-1">
              <FiTrendingUp className="w-3 h-3 text-purple-500" /> TEAM BV
            </div>
            <div className="text-lg font-bold text-slate-800">
              {rootStats?.team_bv || 0} BV
            </div>
            
            {/* ✅ Total Earnings */}
            <div className="flex items-center justify-end gap-1 text-xs font-medium text-slate-500 mt-2">
              <FiDollarSign className="w-3 h-3 text-amber-500" /> 
              Earned: {formatCurrency(rootStats?.total_earnings || 0)}
            </div>
          </div>
          
          {/* Action Toggle */}
          <div className={`
            w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300
            ${isOpen 
              ? 'bg-emerald-50 border-emerald-300 text-emerald-600 rotate-180' 
              : 'bg-slate-100 border-slate-200 text-slate-600 group-hover:bg-slate-200'
            }
          `}>
            <FiChevronDown className="w-5 h-5" />
          </div>
        </div>
      </div>
      
      {/* Expandable Content Area */}
      <div className={`
        transition-[max-height,padding] duration-500 ease-in-out
        ${isOpen ? 'max-h-[800px] opacity-100 pb-6' : 'max-h-0 opacity-0 pb-0'}
      `}>
        <div className="border-t border-slate-200 bg-slate-50/70 p-4 sm:p-6">
          
          {/* Visualization Container */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden relative h-[550px] shadow-inner">
            
            {/* Tree Controls / Overlay */}
            <div className="absolute top-4 left-4 z-10 flex gap-2">
               {/* ✅ Network Summary Stats */}
               <div className="bg-white px-3 py-2 rounded-xl shadow-md border border-slate-200 text-xs font-semibold text-slate-600">
                  Members: <span className="text-slate-900 font-bold">{network.members.length}</span>
               </div>
               <div className="bg-white px-3 py-2 rounded-xl shadow-md border border-slate-200 text-xs font-semibold text-emerald-700">
                  Team BV: <span className="font-bold">{networkSummary?.total_team_bv || 0}</span>
               </div>
               <div className="bg-white px-3 py-2 rounded-xl shadow-md border border-slate-200 text-xs font-semibold text-amber-700">
                  Earnings: <span className="font-bold">{formatCurrency(networkSummary?.total_earnings || 0)}</span>
               </div>
               {networkSummary?.binary_income > 0 && (
                 <div className="bg-white px-3 py-2 rounded-xl shadow-md border border-slate-200 text-xs font-semibold text-green-700">
                    Binary: <span className="font-bold">{formatCurrency(networkSummary?.binary_income || 0)}</span>
                 </div>
               )}
            </div>

            {/* Background Grid Pattern */}
            <div className="absolute inset-0 opacity-[0.05]" 
                 style={{ backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
            </div>
            
            <PanZoomContainer>
              <div className="pt-16 pb-16 min-w-full flex justify-center">
                <BinaryTreeNode 
                  member={rootUser} 
                  allMembers={network.members} 
                  depth={0} 
                />
              </div>
            </PanZoomContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

// Updated LegStatSection component with BV
function LegStatSection({ label, count, bv, color, icon: Icon }: any) {
  return (
    <div className="flex items-center min-w-20 gap-2">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${color} bg-opacity-10 border border-current`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-xl font-extrabold text-slate-900">{count}</div>
        <div className={`text-[10px] uppercase font-bold ${color} tracking-wider`}>
            {label}
        </div>
        {/* ✅ Show BV for this leg */}
        <div className="text-xs text-slate-500 font-medium mt-0.5">
          {bv} BV
        </div>
      </div>
    </div>
  );
}