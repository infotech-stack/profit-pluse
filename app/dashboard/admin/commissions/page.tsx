'use client';

import React from 'react';
import { 
  FaBox, FaList, FaFileExport, FaDownload, FaSyncAlt, FaUser, FaChevronDown, FaCalendarAlt, FaFingerprint,  FaShoppingBag
} from 'react-icons/fa';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import * as XLSX from 'xlsx';

// Hooks & Utils 
import { useCommissions } from '@/src/hooks/useCommissions';
import { formatCurrency, getMemberDisplayName } from '@/src/lib/utils/commissionUtils';
import { renderSortIcon, calculateTableTotals } from '@/src/lib/utils/tableUtils';
import { STATUS_OPTIONS, DATE_RANGE_OPTIONS, SUMMARY_CARDS_CONFIG } from '@/src/lib/constants/commissionConstants';

// Components
import { StatsCard } from '@/app/components/common/statsCard';
import { SearchInput } from '@/app/components/common/searchInput';
import { FilterSelect } from '@/app/components/common/filterSelect';
import { LoadingState } from '@/app/components/common/loadingState';
import { EmptyState } from '@/app/components/common/emptyState';
import { StatusBadge } from '@/app/components/common/statusBadge';
import { Commission } from '@/src/types/commission';

/**
 * REFINED COMMISSION DETAIL CARD
 * This component handles the internal alignment for the expanded view
 */
const CommissionItemRow = ({ commission }: { commission: Commission }) => {
  const product = commission.orders?.order_items?.[0]?.products;
  const order = commission.orders;

  return (
    <div className="group relative bg-white rounded-xl border border-slate-200 p-4 hover:border-emerald-500/50 hover:shadow-md transition-all duration-300">
      <div className="flex flex-col lg:flex-row gap-5">
        {/* Product Image & Basic Info */}
        <div className="flex gap-4 flex-1">
          <div className="h-20 w-20 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-100">
            {product?.product_images?.[0]?.image_url ? (
              <img 
                src={product.product_images[0].image_url} 
                alt={product.product_name} 
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-slate-400">
                <FaShoppingBag size={24} />
              </div>
            )}
          </div>
          
          <div className="flex flex-col justify-center min-w-0">
            <h4 className="text-sm font-bold text-slate-900 truncate mb-1">
              {product?.product_name || 'Direct Commission'}
            </h4>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              <span className="flex items-center gap-1">
                <FaFingerprint className="text-slate-400" /> {order?.order_number || 'N/A'}
              </span>
              <span className="h-1 w-1 rounded-full bg-slate-300" />
              <span className="flex items-center gap-1">
                <FaCalendarAlt className="text-slate-400" /> {new Date(commission.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        {/* Financial Details */}
        <div className="flex items-center justify-between lg:justify-end gap-8 px-2 lg:px-0 border-t lg:border-t-0 pt-3 lg:pt-0">
          <div className="text-left lg:text-right">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Level {commission.level}</p>
            <p className="text-lg font-black text-slate-900 leading-none">{formatCurrency(commission.commission_amount)}</p>
          </div>
          
          <div className="flex flex-col items-end gap-1.5">
             <StatusBadge status={commission.status} compact />
             <span className="text-[10px] font-medium text-slate-400">Order: {order?.status || 'N/A'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const exportToExcel = (members: any[], filterFn: (commissions: any[]) => any[]) => {
  const exportData = members.flatMap((member) => {
    const activeCommissions = filterFn(member.commissions || []);
    return activeCommissions.map((comm) => ({
      'Member Name': member.full_name || 'N/A',
      'Member Email': member.email,
      'Member Phone': member.phone || 'N/A',
      'Commission ID': comm.id,
      'Amount': comm.commission_amount,
      'Status': comm.status,
      'Level': comm.level,
      'Order Number': comm.orders?.order_number || 'N/A',
      'Order Status': comm.orders?.status || 'N/A',
      'Product': comm.orders?.order_items?.[0]?.products?.product_name || 'N/A',
      'Created At': new Date(comm.created_at).toLocaleDateString(),
    }));
  });
  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Commissions");
  XLSX.writeFile(workbook, `Commissions_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
};

const SummarySection = ({ summary, loading }: { summary: any; loading: boolean }) => (
  <div className="mb-8">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
      {SUMMARY_CARDS_CONFIG.map((card) => (
        <StatsCard
          key={card.id}
          title={card.title}
          icon={card.icon}
          colors={card.colors}
          value={card.getValue(summary)}
          details={card.getDetails(summary)}
          loading={loading}
        />
      ))}
    </div>
  </div>
);

const FilterSection = ({ searchQuery, setSearchQuery, statusFilter, setStatusFilter, dateRangeFilter }: any) => (
  <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 mb-8 border border-slate-200">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5">
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Search Members</label>
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search name, email, or phone..."
        />
      </div>
      <div className="lg:col-span-3">
        <FilterSelect
          value={statusFilter}
          onChange={setStatusFilter}
          options={STATUS_OPTIONS}
          label="Status Filter"
        />
      </div>
      <div className="lg:col-span-4">
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Date Range</label>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <FilterSelect
              value={dateRangeFilter.selectedRange}
              onChange={dateRangeFilter.setSelectedRange}
              options={DATE_RANGE_OPTIONS}
            />
          </div>
          {dateRangeFilter.selectedRange === 'custom' && (
            <div className="flex gap-2 mt-2 sm:mt-0">
              <DatePicker
                selected={dateRangeFilter.customDates.start}
                onChange={(date) => dateRangeFilter.setCustomDates((prev: any) => ({ ...prev, start: date }))}
                placeholderText="Start"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <DatePicker
                selected={dateRangeFilter.customDates.end}
                onChange={(date) => dateRangeFilter.setCustomDates((prev: any) => ({ ...prev, end: date }))}
                placeholderText="End"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
);

export default function CommissionsPage() {
  const {
    summary,
    loading,
    searchQuery,
    setSearchQuery,
    expandedMembers,
    sortConfig,
    statusFilter,
    setStatusFilter,
    dateRangeFilter,
    filteredMembers,
    filterCommissions,
    fetchCommissions,
    handleSort,
    toggleMemberExpand,
  } = useCommissions();

  if (loading) return <LoadingState message="Loading commissions data..." fullScreen />;

  const { totalMembers, totalCommissions, totalAmount } = calculateTableTotals(filteredMembers, filterCommissions);

  return (
    <div className="min-h-screen pb-9 ">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Commission Management
              </h1>
              <p className="text-slate-500 mt-1 text-base">
                Track and manage member payouts and order settlements
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchCommissions}
                className="flex-1 sm:flex-none inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all text-sm font-bold shadow-sm"
              >
                <FaSyncAlt className={`h-3.5 w-3.5 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                onClick={() => exportToExcel(filteredMembers, filterCommissions)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-all text-sm font-bold shadow-lg shadow-emerald-200"
              >
                <FaDownload className="h-3.5 w-3.5 mr-2" />
                Export Excel
              </button>
            </div>
          </div>
        </header>

        <SummarySection summary={summary} loading={loading} />

        <FilterSection
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          dateRangeFilter={dateRangeFilter}
        />

        {/* Members Table Section */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden">
          <div className="px-8 py-5 border-b border-slate-100 bg-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-lg font-black text-slate-800">Member Overview</h2>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full uppercase">
                {filteredMembers.length} Active Members
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-separate border-spacing-0">
              <thead>
                <tr className="bg-slate-50/80">
                  <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest cursor-pointer hover:text-emerald-600 transition-colors" onClick={() => handleSort('name')}>
                    <div className="flex items-center gap-2">Member {renderSortIcon('name', sortConfig.key, sortConfig.direction)}</div>
                  </th>
                  <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest cursor-pointer hover:text-emerald-600 transition-colors" onClick={() => handleSort('amount')}>
                    <div className="flex items-center gap-2">Earnings {renderSortIcon('amount', sortConfig.key, sortConfig.direction)}</div>
                  </th>
                  <th className="hidden md:table-cell px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest">Orders</th>
                  <th className="hidden lg:table-cell px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest">Breakdown</th>
                  <th className="px-8 py-4 text-right text-[11px] font-bold text-slate-500 uppercase tracking-widest">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-20 text-center">
                      <EmptyState title="No matching records" description="Try adjusting your filters or search terms." />
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => {
                    const memberCommissions = filterCommissions(member.commissions || []);
                    const isExpanded = expandedMembers.has(member.id);

                    return (
                      <React.Fragment key={member.id}>
                        <tr 
                          className={`group hover:bg-slate-50 transition-all duration-300 cursor-pointer ${isExpanded ? 'bg-emerald-50/20' : ''}`}
                          onClick={() => toggleMemberExpand(member.id)}
                        >
                          <td className="px-8 py-5">
                            <div className="flex items-center gap-4">
                              <div className="h-11 w-11 rounded-xl bg-linear-to-br from-slate-100 to-slate-100 flex items-center justify-center text-slate-700 font-bold  shadow-emerald-100">
                                {member.full_name?.charAt(0) || <FaUser />}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-900 mb-0.5 group-hover:text-emerald-600 transition-colors">{getMemberDisplayName(member)}</p>
                                <p className="text-xs text-slate-500 font-medium">{member.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-5">
                            <p className="text-base font-black text-slate-900">{formatCurrency(member.totalCommissionAmount)}</p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{memberCommissions.length} Transactions</span>
                            </div>
                          </td>
                          <td className="hidden md:table-cell px-8 py-5">
                            <div className="flex items-center gap-2 bg-slate-100 w-fit px-3 py-1 rounded-lg border border-slate-200/50">
                              <FaBox className="h-3 w-3 text-slate-500" />
                              <span className="text-xs font-bold text-slate-700">{member.totalOrders}</span>
                            </div>
                          </td>
                          <td className="hidden lg:table-cell px-8 py-5">
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(member.commissionStatuses || {}).map(([status, count]) => (
                                (count as number) > 0 && <StatusBadge key={status} status={status} showCount={count as number} compact />
                              ))}
                            </div>
                          </td>
                          <td className="px-8 py-5 text-right">
                            <div className={`inline-flex items-center justify-center h-8 w-8 rounded-full transition-all duration-300 ${isExpanded ? 'bg-emerald-600 text-white rotate-180' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                              <FaChevronDown size={12} />
                            </div>
                          </td>
                        </tr>
                        
                        {/* THE REFINED EXPANDED CONTENT */}
                        {isExpanded && (
                          <tr>
                            <td colSpan={5} className="p-0 border-l-4 border-l-emerald-500 bg-slate-50/30">
                              <div className="px-8 py-8 animate-in fade-in slide-in-from-top-4 duration-300">
                                <div className="max-w-8xl">
                                  <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                      <div className="p-2 bg-white rounded-lg shadow-sm border border-slate-200">
                                        <FaList className="text-emerald-600" size={14} />
                                      </div>
                                      <div>
                                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider">Transaction Records</h4>
                                        <p className="text-xs text-slate-500 font-medium">Detailed history of commissions earned by {member.full_name}</p>
                                      </div>
                                    </div>
                                    <div className="h-px flex-1 bg-slate-200 mx-8 hidden md:block" />
                                    
                                  </div>

                                  <div className="grid grid-cols-1 gap-4">
                                    {memberCommissions.length > 0 ? (
                                      memberCommissions.map((comm: Commission) => (
                                        <CommissionItemRow key={comm.id} commission={comm} />
                                      ))
                                    ) : (
                                      <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-300">
                                        <p className="text-sm text-slate-500 font-medium">No commission items found for this period.</p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Table Summary */}
          <div className="bg-emerald-50 px-8 py-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex items-center gap-8">
                <div className="border-r border-slate-700 pr-8">
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Total Members</p>
                  <p className="text-slate-800 text-xl font-black">{totalMembers}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Total Commissions</p>
                  <p className="text-slate-800  text-xl font-black">{totalCommissions}</p>
                </div>
              </div>

              <div className="flex items-center gap-6 w-full md:w-auto justify-between">
                <div className="text-right">
                  <p className="text-emerald-900 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Settlement Total</p>
                  <p className="text-slate-900 text-3xl font-black tracking-tight">{formatCurrency(totalAmount)}</p>
                </div>
                <button 
                  onClick={() => exportToExcel(filteredMembers, filterCommissions)}
                  className="bg-emerald-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-900/20"
                >
                  <FaFileExport />
                  Download Report
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}