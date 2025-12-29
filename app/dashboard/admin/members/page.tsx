'use client';

import { LoadingState } from '@/app/components/common/loadingState';
import { SearchInput } from '@/app/components/common/searchInput';
import { NetworkSection } from '@/app/dashboard/admin/components/networkSection';
import { NetworkListView } from '@/app/dashboard/admin/components/networkListView';
import { VIEW_MODE_OPTIONS } from '@/src/lib/constants/networkConstants';
import { useNetwork } from '@/src/hooks/useNetwork';
import { 
  FiRefreshCw, FiSearch, FiFilter, FiUsers, FiShare2, FiLayers, 
  FiTrendingUp, FiMaximize, FiTarget
} from 'react-icons/fi';
import { TbHierarchy2, TbGridDots } from 'react-icons/tb';
import { IoList } from 'react-icons/io5';
import { Search } from 'lucide-react';

export default function AdminNetworkPage() {
  const { loading, viewMode, searchTerm, error, stats, filteredMembers, filteredNetworks, setViewMode, setSearchTerm, fetchNetworkData } = useNetwork();

  // --- UPDATED Stat Data for Professional Design ---
  const statData = [
    // Using explicit Tailwind classes for safety and consistency
    { label: "Total Networks", value: stats.totalNetworks, icon: FiShare2, iconClass: "text-emerald-600 bg-emerald-100/70", accentColor: "bg-emerald-500", hoverBorder: "hover:border-emerald-300", hoverText: "group-hover:text-emerald-700" },
    { label: "Total Members", value: stats.totalMembers, icon: FiUsers, iconClass: "text-indigo-600 bg-indigo-100/70", accentColor: "bg-indigo-500", hoverBorder: "hover:border-indigo-300", hoverText: "group-hover:text-indigo-700" },
    { label: "Direct Referrals", value: stats.directReferrals, icon: FiLayers, iconClass: "text-amber-600 bg-amber-100/70", accentColor: "bg-amber-500", hoverBorder: "hover:border-amber-300", hoverText: "group-hover:text-amber-700" },
    { label: "Active Nodes", value: stats.totalNetworks * 2, icon: FiTrendingUp, iconClass: "text-rose-600 bg-rose-100/70", accentColor: "bg-rose-500", hoverBorder: "hover:border-rose-300", hoverText: "group-hover:text-rose-700" },
  ];

  if (loading) return <LoadingState message="Synchronizing network data and calculating tree structures..." />;

  return (
    <div className="min-h-screen pb-12 font-sans text-slate-800">
      
      {/* Header Section */}
      <div className="mb-8 border-b border-slate-200 pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Network Genealogy</h1>
            <p className="text-slate-500 mt-1 font-medium">Visualize organizational hierarchy and track commission flow in real-time.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 px-3 py-1 bg-white text-emerald-700 text-xs font-semibold rounded-full border border-emerald-300 shadow-md">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              System Active
            </span>
            <button 
              onClick={fetchNetworkData} 
              className="p-2.5 bg-white text-slate-500 hover:text-emerald-600 border border-slate-300 hover:border-emerald-300 rounded-xl shadow-sm transition-all"
              title="Refresh Network Data"
            >
              <FiRefreshCw className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <main>
        
        {/* --- REDESIGNED Stats Grid - Professional & Elegant --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6 mb-10">
          {statData.map((stat, idx) => (
            <div 
              key={idx} 
              // Clean white card with subtle shadow and border. 'group' enables hover effects on children.
              className={`bg-white p-6 rounded-2xl shadow-xl border border-slate-100 transition-all duration-300 transform hover:shadow-2xl hover:scale-[1.01] ${stat.hoverBorder} relative overflow-hidden group`}
            >
              {/* Subtle accent color strip on the left - adds elegance without being 'over color' */}
              <div className={`absolute top-0 left-0 h-full w-1 ${stat.accentColor} opacity-20 transition-all group-hover:w-1.5`}/>
              
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">{stat.label}</p>
                  {/* Large, bold value with hover color change */}
                  <h3 className={`text-4xl font-extrabold text-slate-900 tracking-tight ${stat.hoverText} transition-colors`}>
                    {stat.value}
                  </h3>
                </div>
                
                {/* Clean Icon Presentation: Icon in a light, rounded square/circle with a matching accent color */}
                <div className={`p-3 rounded-xl ${stat.iconClass}`}>
                  <stat.icon className="w-6 h-6" />
                </div>
              </div>
              
              {/* Subtle footer for elegance (Placeholder for metrics/trend) */}
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">View detailed metrics</span>
                <span className={`text-xs font-bold text-slate-400 group-hover:text-slate-600 transition-colors`}>
                    &rarr;
                </span>
              </div>
            </div>
          ))}
        </div>
        {/* --- END REDESIGNED Stats Grid --- */}

        {/* Toolbar Section - Floating Card */}
        <div className="sticky top-16 z-10 bg-white p-4 rounded-xl border border-slate-200 shadow-lg mb-6 flex flex-col lg:flex-row gap-4 justify-between items-center">
          <div className="w-full lg:w-96">
            <SearchInput 
              value={searchTerm} 
              onChange={setSearchTerm} 
              placeholder="Search root, member name, email or ID..." 
              icon={Search} 
              className="border border-slate-200 bg-slate-50 focus:bg-white rounded-xl focus:ring-1 focus:ring-amber-500 transition-all text-sm py-2.5" 
            />
          </div>
          
          <div className="flex items-center gap-3 w-full lg:w-auto justify-end px-2">
            
            {/* View Mode Toggle */}
            <div className="flex bg-slate-100 p-1 rounded-xl shadow-inner border border-slate-200">
              {VIEW_MODE_OPTIONS.map((option) => {
                const Icon = option.value === 'tree' ? TbHierarchy2 : option.value === 'list' ? IoList : TbGridDots;
                const isActive = viewMode === option.value;
                return (
                  <button key={option.value} onClick={() => setViewMode(option.value as any)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all duration-200 ${isActive ? 'bg-white text-slate-900 shadow-md shadow-slate-300/30' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'}`}>
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{option.label}</span>
                  </button>
                );
              })}
            </div>
            
            <div className="w-px h-8 bg-slate-200 mx-1 hidden lg:block" />
            
            <button className="px-4 py-2.5 text-slate-600 hover:bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors shadow-sm">
              <FiFilter className="w-4 h-4" /> Filter
            </button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-300 text-red-800 rounded-xl flex items-center gap-3 shadow-md">
            <FiTarget className="w-5 h-5 text-red-500 animate-pulse" />
            <span className="text-sm font-medium">Network Error: Could not load data. {error}</span>
          </div>
        )}

        {/* Content Area */}
        {!error && (
          <div className="space-y-8">
            {viewMode === 'tree' ? (
               filteredNetworks.length === 0 ? <EmptyState message="No root networks found matching your criteria." /> : 
               <div className="space-y-6">
                 {filteredNetworks.map((net, i) => (
                    <NetworkSection key={net.id || i} network={net} />
                 ))}
               </div>
            ) : viewMode === 'list' ? (
              <NetworkListView members={filteredMembers} />
            ) : (
              <GridView networks={filteredNetworks} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

// --- GridView Component (Refined) ---

function GridView({ networks }: { networks: any[] }) {
  if (networks.length === 0) return <EmptyState message="No root networks available to display in Grid View." />;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {networks.map((network, index) => {
        const leftCount = network.members.filter((m: any) => m.position === 'left').length;
        const rightCount = network.members.filter((m: any) => m.position === 'right').length;
        
        return (
          <div key={index} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xl hover:shadow-2xl hover:border-emerald-300 transition-all duration-300 group cursor-pointer">
            <div className="flex items-center gap-4 mb-4 border-b border-slate-100 pb-4">
              <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-lg shadow-lg group-hover:bg-emerald-600 transition-colors">
                {network.root_parent_name?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 text-lg truncate">{network.root_parent_name}</h3>
                <p className="text-xs text-slate-500 truncate">{network.root_parent_email}</p>
              </div>
            </div>
            
            <div className="flex justify-around items-center bg-slate-50 rounded-xl p-4 mb-5 border border-slate-100">
               <LegStatGrid label="LEFT LEG" count={leftCount} color="text-emerald-600" />
               <div className="h-10 w-px bg-slate-200"/>
               <LegStatGrid label="RIGHT LEG" count={rightCount} color="text-amber-600" />
               <div className="h-10 w-px bg-slate-200"/>
               <LegStatGrid label="TOTAL NODES" count={network.members.length} color="text-slate-700" />
            </div>

            <button className="w-full py-3 text-sm font-bold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl group-hover:bg-emerald-50 group-hover:text-emerald-700 transition-colors shadow-sm">
              View Genealogy Tree
            </button>
          </div>
        );
      })}
    </div>
  );
}

function LegStatGrid({ label, count, color }: { label: string, count: number, color: string }) {
    return (
        <div className="text-center">
            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{label}</div>
            <div className={`text-xl font-extrabold ${color} mt-1`}>{count}</div>
        </div>
    );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-slate-300 shadow-inner">
      <div className="p-4 bg-amber-50 rounded-full mb-3 border border-amber-100">
        <FiMaximize className="w-6 h-6 text-amber-500" />
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-1">No Visualization Available</h3>
      <p className="text-slate-500 text-sm max-w-sm text-center">{message}</p>
    </div>
  );
}