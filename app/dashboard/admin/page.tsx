'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users,
  DollarSign,
  ShoppingCart,
  Package,
  CreditCard,
  TrendingUp,
  Truck,
  BarChart3,
  Activity,
  AlertCircle,
  Calendar,
  UserCheck,
  PackageCheck,
  Clock,
  UserPlus,
  Target,
  Percent,
  Award,
  PieChart,
  BarChart as BarChartIcon,
  TrendingUp as TrendingUpIcon,
  Download,
  RefreshCw,
  ChevronRight,
  Phone,
  Mail,
  ArrowUpRight,
  IndianRupee,
} from 'lucide-react';
import { supabase } from '@/src/lib/supabase-client';
import OrderStatusChart from './dashboard/components/OrderStatusChart';
import RevenueChart from './dashboard/components/RevenueChart';
import { LoadingState } from '@/app/components/common/loadingState';
import { FaRupeeSign } from 'react-icons/fa';

interface DashboardData {
  overview: {
    total_members: number;
    total_orders: number;
    total_products: number;
    total_drivers: number;
    active_drivers: number;
    total_revenue: number;
    total_commissions: number;
    total_payouts: number;
  };
  stats: {
    members: {
      total: number;
      new_this_period: number;
      active: number;
      growth_rate: string;
    };
    orders: {
      total: number;
      completed: number;
      pending: number;
      cancelled: number;
      total_revenue: number;
      avg_order_value: number;
      conversion_rate: string;
    };
    products: {
      total: number;
      categories: number;
      low_stock: number;
      out_of_stock: number;
    };
    drivers: {
      total: number;
      active: number;
      inactive: number;
      suspended: number;
      top_performer: any;
      avg_acceptance_rate: string;
    };
    financial: {
      totalRevenue: number;
      totalPayouts: number;
      pendingPayouts: number;
      netProfit: number;
      walletBalances: {
        available: number;
        locked: number;
        total_earned: number;
      };
    };
    commissions: {
      totalCommissions: number;
      pendingCommissions: number;
      paidCommissions: number;
      commissionRate: string;
      topEarners: Array<{ member_id: string; amount: number }>;
      distributionByLevel: {
        level1: number;
        level2: number;
        level3: number;
      };
    };
  };
  charts: {
    revenue_trend: {
      labels: string[];
      data: number[];
      total: number;
    };
    order_status_distribution: {
      total: number;
      distribution: Record<string, number>;
      percentages: Record<string, string>;
    };
    top_categories: {
      labels: string[];
      data: number[];
    };
  };
  recent_activity: {
    orders: Array<any>;
    registrations: Array<any>;
  };
  period: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [timeRange, setTimeRange] = useState('month');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          router.push('/auth/login');
          return;
        }
        const userRole = session.user.user_metadata?.role;
        if (userRole !== 'admin') {
          router.push('/dashboard');
          return;
        }
        setUser(session.user);
        setLoading(false);
      } catch (err) {
        console.error('Auth error:', err);
        router.push('/auth/login');
      }
    };
    checkAuth();
  }, [router]);

  useEffect(() => {
    if (user) fetchDashboardData();
  }, [timeRange, user]);

  const fetchDashboardData = async () => {
    try {
      setRefreshing(true);
      setError(null);
      const response = await fetch(`/api/admin/dashboard/stats?period=${timeRange}`);
      if (!response.ok) throw new Error('Failed to fetch dashboard data');
      const result = await response.json();
      if (result.success) {
        setDashboardData(result.data);
      } else {
        throw new Error(result.error || 'Failed to load dashboard data');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleExport = () => {
    if (!dashboardData) {
      alert('No data available to export');
      return;
    }
    try {
      let csvContent = `Export Date: ${new Date().toLocaleString()}\nTime Range: ${timeRange}\n\n`;
      
      // Overview
      csvContent += '=== OVERVIEW ===\nMetric,Value\n';
      Object.entries(dashboardData.overview).forEach(([key, val]) => {
        csvContent += `${key.replace(/_/g, ' ').toUpperCase()},${val}\n`;
      });

      // Simple Order loop
      csvContent += '\n=== RECENT ORDERS ===\nOrder Number,Customer,Amount,Status\n';
      dashboardData.recent_activity.orders.forEach(o => {
        csvContent += `${o.order_number},${o.customer_email},${o.total_amount},${o.order_status}\n`;
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dashboard_report_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
    } catch (error) {
      alert('Export failed');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'delivered': case 'completed': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'processing': case 'pending': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'shipped': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'cancelled': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-slate-50 text-slate-700 border-slate-100';
    }
  };

  if (loading) return <LoadingState message="Loading Admin Panel..." fullScreen />;

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Data Fetch Error</h2>
          <p className="text-slate-500 mb-8">{error}</p>
          <div className="flex gap-3">
            <button onClick={fetchDashboardData} className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-all">Retry</button>
            <button onClick={() => router.push('/')} className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold hover:bg-slate-200 transition-all">Home</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen ">
      <div className="pb-10">
        
        {/* HEADER SECTION */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Admin Dashboard</h1>
         
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="pl-10 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-emerald-500 outline-none appearance-none shadow-sm cursor-pointer"
              >
                <option value="day">Today</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
                <option value="year">Last Year</option>
              </select>
            </div>

            {/* <button
              onClick={fetchDashboardData}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition-all shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button> */}

            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-all shadow-md shadow-emerald-100"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {dashboardData && (
          <>
            {/* TOP METRICS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
              {[
                { label: 'Total Revenue', value: formatCurrency(dashboardData.overview.total_revenue), icon: IndianRupee , color: 'emerald', growth: '8.2%' },
                { label: 'Total Orders', value: dashboardData.overview.total_orders, icon: ShoppingCart, color: 'blue', growth: '12.5%' },
                { label: 'Total Members', value: dashboardData.overview.total_members, icon: Users, color: 'purple', growth: '15.3%' },
                { label: 'Active Drivers', value: dashboardData.overview.active_drivers, icon: Truck, color: 'amber', growth: '5.7%' },
              ].map((item, i) => (
                <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-xl bg-${item.color}-50 text-${item.color}-600`}>
                      <item.icon size={24} />
                    </div>
                    <div className={`flex items-center gap-1 text-xs font-bold text-${item.color}-600 bg-${item.color}-50 px-2 py-1 rounded-lg`}>
                      <TrendingUp size={12} /> {item.growth}
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">{item.value}</h3>
                  <p className="text-sm font-medium text-slate-500 mt-1">{item.label}</p>
                </div>
              ))}
            </div>

            {/* CHARTS SECTION */}
           {/* CHARTS SECTION */}
<div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
  {/* Revenue Analytics Card - Full width on mobile/tablet, half on xl+ */}
  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm xl:col-span-1">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Revenue Analytics</h2>
        <p className="text-sm text-slate-500">Income performance over the selected period</p>
      </div>
      <div className="text-right">
        <p className="text-2xl font-black text-emerald-600">{formatCurrency(dashboardData.charts.revenue_trend.total)}</p>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Earned</p>
      </div>
    </div>
    <div className="h-[350px] w-full">
      <RevenueChart 
        data={dashboardData.charts.revenue_trend.labels.map((l, i) => ({ date: l, revenue: dashboardData.charts.revenue_trend.data[i] }))}
        timeRange={timeRange}
        isMobile={isMobile}
      />
    </div>
  </div>

  {/* Order Status Card - Full width on mobile/tablet, half on xl+ */}
  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm xl:col-span-1">
    <div className="mb-8">
      <h2 className="text-xl font-bold text-slate-900">Order Status</h2>
      <p className="text-sm text-slate-500">Fulfillment distribution</p>
    </div>
    <div className="h-[300px] flex items-center justify-center">
      <OrderStatusChart 
        data={Object.entries(dashboardData.charts.order_status_distribution.distribution).map(([status, count]) => ({
          status,
          count,
          percentage: dashboardData.charts.order_status_distribution.percentages[status]
        }))}
        isMobile={isMobile}
      />
    </div>
    <div className="mt-4 grid grid-cols-2 gap-2">
      {Object.entries(dashboardData.charts.order_status_distribution.distribution).slice(0, 4).map(([status, count]) => (
        <div key={status} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <p className="text-[10px] uppercase font-bold text-slate-400">{status}</p>
          <p className="text-lg font-bold text-slate-800">{count}</p>
        </div>
      ))}
    </div>
  </div>
</div>

            {/* SECONDARY MINI STATS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Completed', val: dashboardData.stats.orders.completed, icon: PackageCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                { label: 'Pending', val: dashboardData.stats.orders.pending, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Conversion', val: `${dashboardData.stats.orders.conversion_rate}%`, icon: Percent, color: 'text-indigo-600', bg: 'bg-indigo-50' },
                { label: 'Low Stock', val: dashboardData.stats.products.low_stock, icon: AlertCircle, color: 'text-rose-600', bg: 'bg-rose-50' },
              ].map((s, i) => (
                <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-4">
                  <div className={`p-2.5 rounded-xl ${s.bg} ${s.color}`}>
                    <s.icon size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase">{s.label}</p>
                    <p className="text-lg font-extrabold text-slate-900">{s.val}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* DETAILED TABLES SECTION */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              
              {/* RECENT ORDERS */}
              <div className="xl:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-900">Recent Transactions</h2>
                  <Link href="/dashboard/admin/orders" className="text-sm font-bold text-emerald-600 hover:underline">View Ledger</Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50 text-slate-400 text-[11px] uppercase tracking-widest font-bold">
                        <th className="px-6 py-4">Order Details</th>
                        <th className="px-6 py-4">Amount</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dashboardData.recent_activity.orders.map((order) => (
                        <tr key={order.order_id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <p className="font-bold text-slate-900 text-sm">{order.order_number}</p>
                            <p className="text-xs text-slate-500">{order.customer_email}</p>
                          </td>
                          <td className="px-6 py-4 font-bold text-slate-700 text-sm">
                            {formatCurrency(order.total_amount)}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase border ${getStatusColor(order.order_status)}`}>
                              {order.order_status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 text-slate-400 hover:text-emerald-600 transition-all">
                              <ArrowUpRight size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* RIGHT COLUMN: TOP PERFORMER & COMMISSIONS */}
              <div className="space-y-8">
                {/* TOP DRIVER */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold text-slate-900">MVP Driver</h2>
                    <Award className="text-amber-500" size={24} />
                  </div>
                  {dashboardData.stats.drivers.top_performer ? (
                    <div className="text-center">
                      <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-emerald-100 shadow-inner">
                        <Truck size={32} />
                      </div>
                      <h3 className="text-xl font-bold text-slate-900">{dashboardData.stats.drivers.top_performer.name}</h3>
                      <p className="text-sm text-slate-500 mb-6">Top reliability score this month</p>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-slate-50 rounded-2xl">
                          <p className="text-2xl font-black text-emerald-600">{dashboardData.stats.drivers.top_performer.performance}%</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Performance</p>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl">
                          <p className="text-2xl font-black text-blue-600">{dashboardData.stats.drivers.top_performer.completed_assignments}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Deliveries</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-10 text-slate-400">No driver data available</div>
                  )}
                </div>

                {/* COMMISSION BOX */}
                <div className="bg-emerald-700 rounded-3xl p-6 text-white shadow-lg shadow-indigo-100 relative overflow-hidden">
                  <div className="relative z-10">
                    <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
                      <TrendingUp size={20} />
                      Commission Pool
                    </h2>
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <span className="text-emerald-50 text-sm">Pending Settlements</span>
                        <span className="text-xl font-bold">{formatCurrency(dashboardData.stats.commissions.pendingCommissions)}</span>
                      </div>
                      <div className="flex justify-between items-end">
                        <span className="text-emerald-50 text-sm">Paid Out</span>
                        <span className="text-xl font-bold">{formatCurrency(dashboardData.stats.commissions.paidCommissions)}</span>
                      </div>
                      <div className="pt-4 mt-4 border-t border-emerald-500/50 flex justify-between items-center">
                        <span className="font-bold text-emerald-100">Total volume</span>
                        <span className="text-3xl font-black">{formatCurrency(dashboardData.stats.commissions.totalCommissions)}</span>
                      </div>
                    </div>
                  </div>
                  {/* Decorative circles */}
                  <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
                </div>
              </div>
            </div>

            {/* BOTTOM SECTION: FINANCIALS & NEW USERS */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 mt-8">
              
              {/* FINANCIAL SUMMARY */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 mb-6">Financial Statement</h2>
                <div className="space-y-4">
                  {[
                    { label: 'Gross Revenue', val: dashboardData.stats.financial.totalRevenue, icon: IndianRupee, color: 'emerald' },
                    { label: 'Net Profit', val: dashboardData.stats.financial.netProfit, icon: CreditCard, color: 'blue' },
                    { label: 'Wallet Liability', val: dashboardData.stats.financial.walletBalances.total_earned, icon: Package, color: 'purple' }
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg bg-${item.color}-100 text-${item.color}-600`}>
                          <item.icon size={18} />
                        </div>
                        <span className="text-sm font-semibold text-slate-600">{item.label}</span>
                      </div>
                      <span className="font-bold text-slate-900">{formatCurrency(item.val)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* NEW REGISTRATIONS */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-slate-900">New Members</h2>
                  <Link href="/dashboard/admin/users" className="text-xs font-bold text-emerald-600">View All</Link>
                </div>
                <div className="space-y-4">
                  {dashboardData.recent_activity.registrations.map((u) => (
                    <div key={u.id} className="flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-linear-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-500">
                          <UserPlus size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800 truncate w-32 sm:w-48">{u.email}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">{u.role}</p>
                        </div>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400">{formatDate(u.created_at).split(',')[0]}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* QUICK ACTIONS */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 mb-6">System Controls</h2>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { label: 'Manage Orders', sub: `${dashboardData.stats.orders.pending} tasks`, icon: ShoppingCart, link: '/dashboard/admin/orders', color: 'blue' },
                    { label: 'User Directory', sub: `${dashboardData.stats.members.total} users`, icon: Users, link: '/dashboard/admin/users', color: 'purple' },
                    { label: 'Fleet Status', sub: `${dashboardData.stats.drivers.active} online`, icon: Truck, link: '/dashboard/admin/drivers', color: 'amber' },
                  ].map((act, i) => (
                    <Link key={i} href={act.link} className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all group">
                      <div className="flex items-center gap-4">
                        <div className={`p-2.5 rounded-xl bg-${act.color}-50 text-${act.color}-600 group-hover:scale-110 transition-transform`}>
                          <act.icon size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{act.label}</p>
                          <p className="text-xs text-slate-400">{act.sub}</p>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-300 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" />
                    </Link>
                  ))}
                </div>
              </div>

            </div>
          </>
        )}
      </div>
    </div>
  );
}