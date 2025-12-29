//app/dashboard/customer/payments/page.tsx

'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/src/lib/auth-context';
import { 
  CreditCard, 
  Clock, 
  CheckCircle, 
  XCircle,
  Filter,
  Eye,
  TrendingUp,
  Wallet,
  AlertCircle
} from 'lucide-react';

interface Payment {
  id: string;
  order_number: string;
  total_amount: number;
  payment_amount: number;
  payment_method: string | null;
  payment_status: string | null;
  created_at: string;
}

interface PaymentStats {
  total: number;
  pending: number;
  paid: number;
  failed: number;
}

export default function PaymentPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<PaymentStats>({
    total: 0,
    pending: 0,
    paid: 0,
    failed: 0
  });
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user?.id) return;

    async function fetchPayments() {
      try {
        const res = await fetch(`/api/payments/user/${user?.id}`);
        const data = await res.json();

        if (data.success) {
          setPayments(data.payments);
          calculateStats(data.payments);
        } else {
          console.error(data.error);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchPayments();
  }, [user?.id]);

  const calculateStats = (payments: Payment[]) => {
    const stats = {
      total: payments.length,
      pending: payments.filter(p => p.payment_status === 'pending').length,
      paid: payments.filter(p => p.payment_status === 'paid').length,
      failed: payments.filter(p => p.payment_status === 'failed').length
    };
    setStats(stats);
  };

  const filteredPayments = payments.filter(payment => {
    if (filter !== 'all' && payment.payment_status !== filter) return false;
    if (search && !payment.order_number.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-4 h-4 text-emerald-600" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-amber-600" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-600" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'paid':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'pending':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-500 rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-sm font-semibold text-emerald-700">Loading Payments</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white shadow mt-5">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Payment <span className='text-emerald-600'>History</span></h1>
              <div className="flex items-center gap-3 text-sm text-gray-600 mt-2">
                <span className="flex items-center gap-1">
                  <CreditCard className="w-4 h-4 text-emerald-500" />
                  All Transactions
                </span>
                <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-4 h-4 text-amber-500" />
                  {payments.length} payments total
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Eye className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search order number..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard 
            title="Total Payments" 
            value={stats.total} 
            icon={CreditCard} 
            color="emerald"
          />
          <StatCard 
            title="Paid" 
            value={stats.paid} 
            icon={CheckCircle} 
            color="emerald"
          />
          <StatCard 
            title="Pending" 
            value={stats.pending} 
            icon={Clock} 
            color="amber"
          />
          <StatCard 
            title="Failed" 
            value={stats.failed} 
            icon={XCircle} 
            color="red"
          />
        </div>

        {/* Filters */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Filter className="text-amber-600" />
            <span className="font-medium text-gray-900">Filter by Status</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${filter === 'all' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              All ({payments.length})
            </button>
            <button
              onClick={() => setFilter('paid')}
              className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${filter === 'paid' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              <CheckCircle className="w-4 h-4" />
              Paid ({stats.paid})
            </button>
            <button
              onClick={() => setFilter('pending')}
              className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${filter === 'pending' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              <Clock className="w-4 h-4" />
              Pending ({stats.pending})
            </button>
            <button
              onClick={() => setFilter('failed')}
              className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${filter === 'failed' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              <XCircle className="w-4 h-4" />
              Failed ({stats.failed})
            </button>
          </div>
        </div>

        {/* Payments Table */}
        {filteredPayments.length === 0 ? (
          <EmptyState isFilter={filter !== 'all'} onClear={() => setFilter('all')} />
        ) : (
          <>
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Order</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Amount</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Method</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Status</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((payment) => (
                      <tr key={payment.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-4 px-4">
                          <div className="font-medium text-gray-900">#{payment.order_number}</div>
                        </td>
                        <td className="py-4 px-4">
                          <div>
                            <div className="font-bold text-emerald-700">{formatCurrency(payment.payment_amount)}</div>
                            <div className="text-sm text-gray-500">Total: {formatCurrency(payment.total_amount)}</div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            {payment.payment_method === 'cash_on_delivery' ? (
                              <Wallet className="w-4 h-4 text-amber-600" />
                            ) : (
                              <CreditCard className="w-4 h-4 text-emerald-600" />
                            )}
                            <span className="text-gray-700">
                              {payment.payment_method === 'online_payment' ? 'Online' : 
                               payment.payment_method === 'cash_on_delivery' ? 'COD' : 
                               'N/A'}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${getStatusColor(payment.payment_status)}`}>
                            {getStatusIcon(payment.payment_status)}
                           <span className="text-sm font-medium">
                            {payment.payment_status 
                                ? payment.payment_status.charAt(0).toUpperCase() + payment.payment_status.slice(1)
                                : 'Pending'}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-gray-700">{formatDate(payment.created_at)}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Summary */}
            <div className="mt-4 text-sm text-gray-600">
              Showing {filteredPayments.length} of {payments.length} payments
            </div>
          </>
        )}

        {/* Help Section */}
        <div className="mt-8 p-4 bg-linear-to-r from-emerald-50/50 to-amber-50/50 rounded-xl border border-emerald-100">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600" />
            <div className="text-sm text-emerald-700">
              Need help with payments? <button className="font-medium hover:underline">Contact support</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// --- Sub Components ---

const StatCard = ({ title, value, icon: Icon, color }: { 
  title: string; 
  value: number; 
  icon: any;
  color: 'emerald' | 'amber' | 'red';
}) => {
  const colorClasses = {
    emerald: 'border-emerald-100 bg-emerald-50 text-emerald-700',
    amber: 'border-amber-100 bg-amber-50 text-amber-700',
    red: 'border-red-100 bg-red-50 text-red-700'
  };

  const iconClasses = {
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600'
  };

  return (
    <div className={`bg-white rounded-xl border p-4 ${colorClasses[color]}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
        </div>
        <div className={`p-2 rounded-lg ${iconClasses[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};

const EmptyState = ({ isFilter, onClear }: { isFilter: boolean, onClear: () => void }) => (
  <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
    <div className="w-20 h-20 mx-auto mb-5 bg-emerald-50 rounded-full flex items-center justify-center">
      <CreditCard className="text-3xl text-emerald-500" />
    </div>
    <h3 className="text-xl font-bold text-gray-900 mb-2">
      {isFilter ? "No matching payments found" : "No payments yet"}
    </h3>
    <p className="text-gray-600 mb-6">
      {isFilter 
        ? "No payments match your selected filter." 
        : "Complete your first order to see payment history."}
    </p>
    <button 
      onClick={isFilter ? onClear : () => window.location.href = '/'} 
      className={`px-6 py-2.5 rounded-lg font-medium ${
        isFilter 
          ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
          : 'bg-amber-600 text-white hover:bg-amber-700'
      }`}
    >
      {isFilter ? 'View All Payments' : 'Start Shopping'}
    </button>
  </div>
);