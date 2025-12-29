// app/admin/components/binaryTreeNode.tsx - UPDATED
import { TreeNodeProps } from '@/src/types/network';
import { FiTrendingUp, FiDollarSign, FiPlus, FiAward, FiUsers } from 'react-icons/fi';
import { FaCrown, FaCheckCircle, FaMedal } from 'react-icons/fa';

export function BinaryTreeNode({ member, allMembers, depth }: TreeNodeProps) {
  const leftChild = allMembers.find(m => m.parent_id === member.user_id && m.position === 'left');
  const rightChild = allMembers.find(m => m.parent_id === member.user_id && m.position === 'right');
  const unpositionedChildren = allMembers.filter(m => m.parent_id === member.user_id && !m.position);
  
  // Preference: Left child takes precedence, then unpositioned children in order
  const effectiveLeft = leftChild || unpositionedChildren[0] || null;
  const effectiveRight = rightChild || unpositionedChildren[1] || null;

  return (
    <div className="flex flex-col items-center">
      {/* Node Card */}
      <div className="relative z-20">
        <NodeCard member={member} depth={depth} />
      </div>

      {/* Connections */}
      {(effectiveLeft || effectiveRight) && (
        <div className="flex flex-col items-center mt-4">
          {/* Vertical connector */}
          <div className="h-6 w-0.5 bg-slate-300"></div>
          
          {/* Branch container */}
          <div className="flex items-start relative">
            {/* Horizontal Line across the top of the branches */}
            <div className="absolute left-0 right-0 top-0 h-0.5 bg-slate-300"></div>

            {/* Left branch */}
            <div className="flex flex-col items-center mr-20">
              {/* Vertical connector down to child node */}
              <div className="h-6 w-0.5 bg-slate-300 transform -translate-y-px"></div>
              
              {/* Child node */}
              <div className="mt-1">
                {effectiveLeft ? (
                  <BinaryTreeNode member={effectiveLeft} allMembers={allMembers} depth={depth + 1} />
                ) : (
                  <EmptyNode position="left" />
                )}
              </div>
            </div>

            {/* Right branch */}
            <div className="flex flex-col items-center ml-20">
              {/* Vertical connector down to child node */}
              <div className="h-6 w-0.5 bg-slate-300 transform -translate-y-px"></div>
              
              {/* Child node */}
              <div className="mt-1">
                {effectiveRight ? (
                  <BinaryTreeNode member={effectiveRight} allMembers={allMembers} depth={depth + 1} />
                ) : (
                  <EmptyNode position="right" />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NodeCard({ member, depth }: { member: any, depth: number }) {
  const isRoot = member.isRootUser;
  const isDirect = member.isDirect;
  const memberStats = member.stats;

  // Format currency for Indian Rupees
  const formatMoney = (val: number) => 
    new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val || 0);

  // Get medal color
  const getMedalColor = (medalName: string) => {
    switch (medalName) {
      case 'Bronze': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'Silver': return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'Gold': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'Platinum': return 'bg-slate-100 text-slate-800 border-slate-300';
      default: return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  // Get member role badge color
  const getRoleColor = (role: string) => {
    switch (role) {
      case 'member': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'customer': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'admin': return 'bg-purple-100 text-purple-800 border-purple-300';
      default: return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className={`
      group relative w-72 bg-white rounded-2xl border border-slate-200
      shadow-xl hover:shadow-2xl hover:border-emerald-500/50
      transition-all duration-300
    `}>
      {/* Top Banner (Color-Coded by Placement) */}
      <div className={`
        absolute top-0 left-0 right-0 h-2 rounded-t-xl transition-colors
        ${isRoot ? 'bg-linear-to-r from-amber-500 to-emerald-500' :
          member.position === 'left' ? 'bg-emerald-500' :
          member.position === 'right' ? 'bg-amber-500' : 'bg-slate-400'
        }
      `}></div>
      
      <div className="p-5 pt-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="relative">
            <div className={`
              w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold
              border border-slate-100 shadow-md
              ${isRoot 
                ? 'bg-amber-500 text-white shadow-amber-500/30' 
                : isDirect ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700'
              }
            `}>
              {isRoot ? <FaCrown className="w-5 h-5" /> : member.name.charAt(0)}
            </div>
            {/* Level Badge */}
            <div className="absolute -bottom-2 -right-2 bg-slate-800 text-white text-xs px-2 py-0.5 rounded-md font-medium shadow-sm">
              L{depth}
            </div>
          </div>
          
          <div className="flex-1 ml-4 text-right min-w-0">
            <h4 className="font-bold text-slate-900 text-base truncate">
              {member.name}
            </h4>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {member.email || 'No email'}
            </p>
            
            {/* Role Badge */}
            <div className={`mt-2 px-2 py-0.5 text-xs font-medium rounded-full border ${getRoleColor(member.role)}`}>
              {member.role}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-slate-100 mb-4"></div>

        {/* Medal Badge (if any) */}
        {memberStats?.medal_level !== 'No Medal' && (
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg mb-3 ${getMedalColor(memberStats?.medal_level)}`}>
            <FaMedal className="w-4 h-4" />
            <span className="text-sm font-bold">{memberStats?.medal_level} Medal</span>
            {memberStats?.medal_color && (
              <div 
                className="w-3 h-3 rounded-full ml-auto border border-current"
                style={{ backgroundColor: memberStats.medal_color }}
              />
            )}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Personal BV */}
          <div className="space-y-1 bg-slate-50 p-2 rounded-lg border border-slate-100">
            <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
              <FiTrendingUp className="text-emerald-500" />
              <span>Personal BV</span>
            </div>
            <div className="font-bold text-slate-800 text-lg">
              {memberStats?.personal_bv || 0}
            </div>
            <div className="text-xs text-slate-500">
              CV: {memberStats?.personal_cv || 0}
            </div>
          </div>
          
          {/* Team BV */}
          <div className="space-y-1 bg-slate-50 p-2 rounded-lg border border-slate-100">
            <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
              <FiUsers className="text-purple-500" />
              <span>Team BV</span>
            </div>
            <div className="font-bold text-slate-800 text-lg">
              {memberStats?.team_bv || 0}
            </div>
            <div className="text-xs text-slate-500">
              Team: {memberStats?.team_size || 0}
            </div>
          </div>
        </div>

        {/* Earnings Row */}
        <div className="mt-3 p-2 bg-linear-to-r from-emerald-50 to-amber-50 rounded-lg border border-emerald-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-sm font-medium text-slate-700">
              <FiDollarSign className="text-amber-600" />
              <span>Total Earnings</span>
            </div>
            <div className="font-bold text-emerald-700">
              {formatMoney(memberStats?.total_earnings || 0)}
            </div>
          </div>
          {memberStats?.binary_income > 0 && (
            <div className="flex items-center justify-between text-xs text-slate-600 mt-1">
              <span>Binary Income:</span>
              <span className="font-semibold">{formatMoney(memberStats.binary_income)}</span>
            </div>
          )}
        </div>

        {/* Leg Stats (if not leaf node) */}
        {(memberStats?.left_team_bv > 0 || memberStats?.right_team_bv > 0) && (
          <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <span>Left: {memberStats.left_team_bv || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-amber-500"></div>
              <span>Right: {memberStats.right_team_bv || 0}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// EmptyNode remains the same
function EmptyNode({ position }: { position: 'left' | 'right' }) {
  const isLeft = position === 'left';
  
  return (
    <div className="group w-64">
      <div className={`
        w-full rounded-2xl border-2 border-dashed p-8
        flex flex-col items-center justify-center shadow-md
        transition-all duration-300 bg-white
        ${isLeft 
          ? 'border-emerald-300 hover:border-emerald-500 hover:bg-emerald-50/50' 
          : 'border-amber-300 hover:border-amber-500 hover:bg-amber-50/50'
        }
      `}>
        <div className={`
          w-12 h-12 rounded-full flex items-center justify-center mb-3
          ${isLeft ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}
        `}>
          <FiPlus className="w-5 h-5" />
        </div>
        <div className="text-center">
          <div className="text-sm font-bold text-slate-800">
            {isLeft ? 'Left Leg' : 'Right Leg'} Slot
          </div>
          <div className={`text-xs mt-1 font-medium ${isLeft ? 'text-emerald-600' : 'text-amber-600'}`}>
            Click to place new member
          </div>
        </div>
      </div>
    </div>
  );
}