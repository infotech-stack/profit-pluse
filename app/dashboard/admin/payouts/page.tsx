'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  FaDollarSign, FaCheckCircle, FaClock, FaTimesCircle, 
  FaDownload, FaSyncAlt, FaUser, FaSearch, FaEye, 
  FaWallet, FaShieldAlt, FaFileInvoiceDollar, FaCalendarAlt,
  FaExclamationTriangle
} from 'react-icons/fa';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { supabase } from '@/src/lib/supabase-client';
import { useAuth } from '@/src/lib/auth-context';

// --- Types ---
interface FilterState {
  type: string;
  status: string;
  start: Date | null;
  end: Date | null;
}

interface Transaction {
  id: string;
  amount: number;
  status: 'pending' | 'completed' | 'rejected' | 'processing';
  transaction_type: string;
  created_at: string;
  reference_id?: string;
  notes?: string;
  source_table?: string;
  member?: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    referral_code?: string;
    avatar_url?: string;
  };
}

interface Summary {
  total_pending: number;
  total_pending_count: number;
  by_type: {
    direct_commission: { count: number; amount: number };
    binary_income: { count: number; amount: number };
    leg_bonus: { count: number; amount: number };
    referral_bonus: { count: number; amount: number };
    medal_reward: { count: number; amount: number };
  };
}

// --- Constants ---
const PAYMENT_TYPES = [
  { value: 'all', label: 'All Categories' },
  { value: 'direct_commission', label: 'Direct Commission' },
  { value: 'binary_income', label: 'Binary Income' },
  { value: 'leg_bonus', label: 'Leg Bonus' },
  { value: 'referral_bonus', label: 'Referral Bonus' },
  { value: 'medal_reward', label: 'Medal Reward' },
  { value: 'withdrawal', label: 'Withdrawal' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
];

// --- Utilities ---
const formatCurrency = (val: number) => 
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);

const formatDate = (date: string, fmt = 'dd MMM yyyy') => date ? format(new Date(date), fmt) : 'N/A';

const generatePaymentId = (transaction: Transaction): string => {
  // Create composite ID if from source table, otherwise use transaction ID
  if (transaction.source_table && transaction.source_table !== 'payment_transactions') {
    return `${transaction.source_table}:${transaction.id}`;
  }
  return transaction.id;
};

// --- Components ---

const StatCard = ({ title, value, count, icon: Icon, colorClass, bgClass }: any) => (
  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between transition-all hover:shadow-md">
    <div>
      <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-800 tracking-tight">{value}</h3>
      {count !== undefined && (
        <span className="text-xs font-medium text-slate-400 mt-1 block">
          {count} {typeof count === 'number' && count === 1 ? 'Request' : 'Requests'}
        </span>
      )}
    </div>
    <div className={`p-4 rounded-lg ${bgClass} ${colorClass}`}>
      <Icon size={24} />
    </div>
  </div>
);

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700 border-amber-200',
    completed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    rejected: 'bg-rose-100 text-rose-700 border-rose-200',
    processing: 'bg-blue-100 text-blue-700 border-blue-200',
  };
  
  const labels: Record<string, string> = {
    pending: 'Pending Review',
    completed: 'Paid',
    rejected: 'Rejected',
    processing: 'Processing'
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${styles[status] || styles.pending} inline-flex items-center gap-1`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === 'pending' ? 'bg-amber-500 animate-pulse' : 'bg-current'}`}></span>
      {labels[status] || status}
    </span>
  );
};

const TypeBadge = ({ type }: { type: string }) => {
  const styles: Record<string, string> = {
    direct_commission: 'bg-purple-50 text-purple-700 border-purple-200',
    binary_income: 'bg-blue-50 text-blue-700 border-blue-200',
    leg_bonus: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    referral_bonus: 'bg-pink-50 text-pink-700 border-pink-200',
    medal_reward: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    withdrawal: 'bg-gray-50 text-gray-700 border-gray-200',
  };

  const labels: Record<string, string> = {
    direct_commission: 'Direct Commission',
    binary_income: 'Binary Income',
    leg_bonus: 'Leg Bonus',
    referral_bonus: 'Referral Bonus',
    medal_reward: 'Medal Reward',
    withdrawal: 'Withdrawal',
  };

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${styles[type] || 'bg-gray-50 text-gray-700 border-gray-200'}`}>
      {labels[type] || type.replace('_', ' ')}
    </span>
  );
};

export default function PayoutManagementPage() {
  const { user, isAuthenticated } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<FilterState>({ 
    type: 'all', 
    status: 'all', 
    start: null, 
    end: null 
  });

  // Modals
  const [activeTx, setActiveTx] = useState<Transaction | null>(null);
  const [rejectTx, setRejectTx] = useState<Transaction | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processingAction, setProcessingAction] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success'
  });

  useEffect(() => { 
    if (isAuthenticated) {
      fetchTransactions(); 
    }
  }, [filters, isAuthenticated]);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: filters.status === 'all' ? '' : filters.status,
        type: filters.type === 'all' ? '' : filters.type,
        ...(filters.start && { start_date: filters.start.toISOString() }),
        ...(filters.end && { end_date: filters.end.toISOString() }),
      });

      const res = await fetch(`/api/admin/payments?${params}`);
      const data = await res.json();
      
      if (data.success) {
        setTransactions(data.transactions || []);
        setSummary(data.summary);
      } else {
        showToast('Failed to fetch transactions', 'error');
      }
    } catch (err) { 
      console.error('Fetch error:', err);
      showToast('Network error while fetching transactions', 'error');
    }
    setLoading(false);
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  const handleApprove = async (paymentIds: string[]) => {
    if (!paymentIds.length || !user?.id) return;
    
    const confirmMsg = `Approve ${paymentIds.length} payout(s)? This action cannot be undone.`;
    if (!confirm(confirmMsg)) return;

    setProcessingAction(true);
    try {
      const res = await fetch('/api/admin/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          payment_ids: paymentIds, 
          admin_id: user.id,
          notes: `Approved by admin ${user.email || user.id}`
        })
      });

      const result = await res.json();
      
      if (res.ok && result.success) {
        showToast(`Successfully approved ${result.approved_count} payment(s)`, 'success');
        setSelectedIds([]);
        fetchTransactions();
      } else {
        showToast(result.error || 'Failed to approve payments', 'error');
      }
    } catch (err) { 
      console.error('Approve error:', err);
      showToast('Network error while approving payments', 'error');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleReject = async (paymentId: string, reason: string) => {
    if (!paymentId || !user?.id || !reason.trim()) return;

    setProcessingAction(true);
    try {
      const res = await fetch('/api/admin/payments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          payment_id: paymentId, 
          admin_id: user.id, 
          rejection_reason: reason 
        })
      });

      const result = await res.json();
      
      if (res.ok && result.success) {
        showToast('Payment rejected successfully', 'success');
        setRejectTx(null);
        setRejectionReason('');
        fetchTransactions();
      } else {
        showToast(result.error || 'Failed to reject payment', 'error');
      }
    } catch (err) { 
      console.error('Reject error:', err);
      showToast('Network error while rejecting payment', 'error');
    } finally {
      setProcessingAction(false);
    }
  };

  const exportExcel = () => {
    if (!transactions.length) {
      showToast('No data to export', 'error');
      return;
    }

    try {
      const ws = XLSX.utils.json_to_sheet(transactions.map(t => ({
        'Transaction ID': t.id,
        'Member Name': t.member?.full_name || 'Unknown',
        'Email': t.member?.email || 'N/A',
        'Phone': t.member?.phone || 'N/A',
        'Amount': t.amount,
        'Type': t.transaction_type,
        'Status': t.status,
        'Date': formatDate(t.created_at, 'yyyy-MM-dd HH:mm'),
        'Notes': t.notes || '',
      })));
      
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Payouts");
      XLSX.writeFile(wb, `Payouts_Report_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
      showToast('Report exported successfully', 'success');
    } catch (err) {
      console.error('Export error:', err);
      showToast('Failed to export report', 'error');
    }
  };

  const filteredData = useMemo(() => {
    return transactions.filter(t => {
      const matchesSearch = searchTerm ? 
        (t.member?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
         t.member?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
         t.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
         t.notes?.toLowerCase().includes(searchTerm.toLowerCase())) : true;
      
      return matchesSearch;
    });
  }, [transactions, searchTerm]);

  const pendingTransactions = useMemo(() => {
    return filteredData.filter(t => t.status === 'pending');
  }, [filteredData]);

  const allSelected = selectedIds.length > 0 && 
    selectedIds.length === pendingTransactions.length;

  const handleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      const pendingIds = pendingTransactions.map(t => generatePaymentId(t));
      setSelectedIds(pendingIds);
    }
  };

  const handleSelectTransaction = (transaction: Transaction) => {
    const paymentId = generatePaymentId(transaction);
    setSelectedIds(prev => 
      prev.includes(paymentId) 
        ? prev.filter(id => id !== paymentId)
        : [...prev, paymentId]
    );
  };

  return (
    <div className="min-h-screen font-sans text-slate-900 bg-gray-50 ">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-in slide-in-from-right-5 ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
        }`}>
          {toast.type === 'success' ? (
            <FaCheckCircle size={20} />
          ) : (
            <FaExclamationTriangle size={20} />
          )}
          <span className="font-medium">{toast.message}</span>
          <button 
            onClick={() => setToast({ ...toast, show: false })}
            className="ml-4 hover:opacity-80"
          >
            ✕
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Payout Management</h1>
            <p className="text-slate-500 mt-1 text-sm">Monitor commissions, approve withdrawals, and audit records.</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={exportExcel}
              disabled={!transactions.length}
              className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 font-medium text-sm rounded-lg border border-slate-200 hover:bg-slate-50 hover:text-emerald-600 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FaDownload /> Export Report
            </button>
            <button 
              onClick={fetchTransactions}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white font-medium text-sm rounded-lg hover:bg-emerald-700 shadow-md shadow-emerald-200 transition-all active:scale-95 disabled:opacity-70"
            >
              <FaSyncAlt className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-5">
          <StatCard 
            title="Total Pending" 
            value={formatCurrency(summary?.total_pending || 0)} 
            count={summary?.total_pending_count || 0}
            icon={FaClock} 
            colorClass="text-amber-600" 
            bgClass="bg-amber-50" 
          />
          <StatCard 
            title="Direct Commission" 
            value={formatCurrency(summary?.by_type?.direct_commission?.amount || 0)} 
            count={summary?.by_type?.direct_commission?.count || 0}
            icon={FaWallet} 
            colorClass="text-emerald-600" 
            bgClass="bg-emerald-50" 
          />
          <StatCard 
            title="Binary Income" 
            value={formatCurrency(summary?.by_type?.binary_income?.amount || 0)} 
            count={summary?.by_type?.binary_income?.count || 0}
            icon={FaShieldAlt} 
            colorClass="text-blue-600" 
            bgClass="bg-blue-50" 
          />
          <StatCard 
            title="Leg Bonuses" 
            value={formatCurrency(summary?.by_type?.leg_bonus?.amount || 0)} 
            count={summary?.by_type?.leg_bonus?.count || 0}
            icon={FaDollarSign} 
            colorClass="text-indigo-600" 
            bgClass="bg-indigo-50" 
          />
        </div>

        {/* Controls Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col xl:flex-row gap-4 justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search member name, email, or transaction ID..." 
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-sm transition-all"
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          
          {/* Filter Group */}
          <div className="flex flex-wrap items-center gap-3">
            <select 
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500" 
              value={filters.type} 
              onChange={e => setFilters(prev => ({...prev, type: e.target.value}))}
            >
              {PAYMENT_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>

            <select 
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500" 
              value={filters.status} 
              onChange={e => setFilters(prev => ({...prev, status: e.target.value}))}
            >
              {STATUS_OPTIONS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-1">
              <div className="px-2 text-slate-400"><FaCalendarAlt /></div>
              <DatePicker 
                selected={filters.start} 
                onChange={(d) => setFilters(prev => ({...prev, start: d}))} 
                placeholderText="Start Date" 
                className="w-28 bg-transparent text-sm outline-none py-1.5" 
              />
              <span className="text-slate-300 mx-1">|</span>
              <DatePicker 
                selected={filters.end} 
                onChange={(d) => setFilters(prev => ({...prev, end: d}))} 
                placeholderText="End Date" 
                className="w-28 bg-transparent text-sm outline-none py-1.5" 
              />
            </div>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center justify-between animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <div className="bg-amber-100 text-amber-700 p-2 rounded-full">
                <FaCheckCircle />
              </div>
              <span className="text-amber-900 font-medium text-sm">
                {selectedIds.length} pending transaction(s) selected
              </span>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => setSelectedIds([])} 
                className="px-3 py-1.5 text-slate-500 hover:text-slate-700 text-sm font-medium"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleApprove(selectedIds)}
                disabled={processingAction}
                className="px-4 py-1.5 bg-amber-600 text-white rounded-md text-sm font-bold shadow-sm hover:bg-amber-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {processingAction ? 'Processing...' : 'Approve All Selected'}
              </button>
            </div>
          </div>
        )}

        {/* Data Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 w-12 text-center">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      onChange={handleSelectAll}
                      checked={allSelected}
                      disabled={pendingTransactions.length === 0}
                    />
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Member Details</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Transaction Type</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Amount</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-20 text-center">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                      <p className="mt-2 text-sm text-slate-400">Loading records...</p>
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-slate-500">
                      <FaFileInvoiceDollar className="mx-auto text-4xl text-slate-200 mb-3" />
                      <p>No transactions found matching your filters.</p>
                    </td>
                  </tr>
                ) : filteredData.map(t => {
                  const paymentId = generatePaymentId(t);
                  const isSelected = selectedIds.includes(paymentId);
                  
                  return (
                    <tr key={t.id} className={`hover:bg-slate-50/80 transition-colors ${isSelected ? 'bg-amber-50/50' : ''}`}>
                      <td className="px-6 py-4 text-center">
                        {t.status === 'pending' && (
                          <input 
                            type="checkbox" 
                            checked={isSelected}
                            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                            onChange={() => handleSelectTransaction(t)}
                          />
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200">
                            {t.member?.avatar_url ? (
                              <img src={t.member.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
                            ) : (
                              <FaUser size={12}/>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 text-sm">
                              {t.member?.full_name || 'Unknown Member'}
                            </p>
                            <p className="text-xs text-slate-500">{t.member?.email}</p>
                            <p className="text-xs text-slate-400">{t.member?.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <TypeBadge type={t.transaction_type} />
                          {t.source_table && t.source_table !== 'payment_transactions' && (
                            <span className="text-xs text-slate-400">
                              From: {t.source_table}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-bold text-slate-900 tabular-nums tracking-tight">
                          {formatCurrency(t.amount)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500 tabular-nums">
                        {formatDate(t.created_at)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => setActiveTx(t)} 
                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                            title="View Details"
                          >
                            <FaEye size={16} />
                          </button>
                          
                          {t.status === 'pending' && (
                            <>
                              <div className="w-px h-4 bg-slate-300 mx-1"></div>
                              <button 
                                onClick={() => handleApprove([paymentId])}
                                disabled={processingAction}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition-colors disabled:opacity-50"
                                title="Approve"
                              >
                                <FaCheckCircle size={16} />
                              </button>
                              <button 
                                onClick={() => setRejectTx(t)} 
                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded transition-colors"
                                title="Reject"
                              >
                                <FaTimesCircle size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 text-xs text-slate-500 flex justify-between items-center">
            <span>
              Showing {filteredData.length} of {transactions.length} entries
              {searchTerm && ` (filtered from ${transactions.length} total)`}
            </span>
            <div className="flex items-center gap-4">
              <span>
                Pending: {pendingTransactions.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* --- Detail Modal --- */}
      {activeTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setActiveTx(null)} />
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800">Transaction Details</h3>
              <button onClick={() => setActiveTx(null)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <FaTimesCircle size={20} />
              </button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-6">
                <span className="text-slate-500 text-sm uppercase tracking-wide">Total Amount</span>
                <div className="text-4xl font-bold text-slate-900 mt-1 mb-2">
                  {formatCurrency(activeTx.amount)}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <StatusBadge status={activeTx.status} />
                  <TypeBadge type={activeTx.transaction_type} />
                </div>
              </div>

              <div className="space-y-4 bg-slate-50 rounded-xl p-4 border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Transaction ID</span>
                  <span className="text-sm font-mono font-medium text-slate-700">
                    {activeTx.id.length > 20 ? `${activeTx.id.substring(0, 20)}...` : activeTx.id}
                  </span>
                </div>
                
                {activeTx.reference_id && (
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Reference ID</span>
                    <span className="text-sm font-mono font-medium text-slate-700">
                      {activeTx.reference_id}
                    </span>
                  </div>
                )}
                
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Beneficiary</span>
                  <span className="text-sm font-medium text-slate-900 text-right">
                    {activeTx.member?.full_name}<br />
                    <span className="text-slate-500">{activeTx.member?.email}</span>
                  </span>
                </div>
                
                {activeTx.source_table && (
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Source Table</span>
                    <span className="text-sm font-medium text-slate-900 capitalize">
                      {activeTx.source_table.replace(/_/g, ' ')}
                    </span>
                  </div>
                )}
                
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Date Created</span>
                  <span className="text-sm font-medium text-slate-900">
                    {formatDate(activeTx.created_at, 'PPpp')}
                  </span>
                </div>
              </div>
              
              {activeTx.notes && (
                <div className="mt-4">
                  <span className="text-xs font-bold text-slate-400 uppercase">Notes</span>
                  <p className="text-sm text-slate-600 mt-1 p-3 bg-slate-50 rounded-lg border border-slate-100">
                    {activeTx.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50">
              <button 
                onClick={() => setActiveTx(null)} 
                className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors"
              >
                Close
              </button>
              {activeTx.status === 'pending' && (
                <button 
                  onClick={() => handleApprove([generatePaymentId(activeTx)])}
                  disabled={processingAction}
                  className="px-4 py-2 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 shadow-sm transition-colors disabled:opacity-70"
                >
                  {processingAction ? 'Processing...' : 'Approve Payout'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- Reject Modal --- */}
      {rejectTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setRejectTx(null)} />
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 overflow-hidden">
            <div className="p-6">
              <div className="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center text-rose-600 mb-4">
                <FaTimesCircle size={24} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Reject Transaction?</h3>
              <p className="text-slate-500 mt-2 text-sm">
                You are about to reject a payment of{' '}
                <span className="font-bold text-slate-900">{formatCurrency(rejectTx.amount)}</span>{' '}
                for <span className="font-bold text-slate-900">{rejectTx.member?.full_name}</span>.
              </p>

              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
                  Reason for rejection <span className="text-rose-500">*</span>
                </label>
                <textarea 
                  className="w-full p-3 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none text-sm resize-none"
                  rows={3}
                  placeholder="e.g. Invalid bank details provided, transaction verification failed, etc."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
                <p className="text-xs text-slate-400 mt-1">
                  This reason will be recorded in the audit log.
                </p>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex gap-3">
              <button 
                onClick={() => {
                  setRejectTx(null);
                  setRejectionReason('');
                }} 
                className="flex-1 px-4 py-2 bg-white border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                disabled={!rejectionReason.trim() || processingAction}
                onClick={() => handleReject(generatePaymentId(rejectTx), rejectionReason)}
                className="flex-1 px-4 py-2 bg-rose-600 text-white font-medium rounded-lg hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors"
              >
                {processingAction ? 'Processing...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}