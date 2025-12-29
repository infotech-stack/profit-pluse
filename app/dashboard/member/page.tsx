//app/dashboard/member/page.tsx

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/src/lib/auth-context';
import {
  Wallet, Package, TrendingUp, Users, 
  RefreshCw, BarChart3, Shield, 
  ChevronRight, LayoutDashboard, Zap,
  IndianRupee
} from 'lucide-react';
import { format } from 'date-fns';
import { supabase } from '@/src/lib/supabase-client';
import { LoadingState } from '@/app/components/common/loadingState';
import { FaRupeeSign } from 'react-icons/fa';

// --- Interfaces ---
interface WalletData { available_balance: number; locked_balance: number; total_earned: number; updated_at: string; }
interface Order { id: string; order_number: string; total_amount: number; status: 'confirmed' | 'pending' | 'cancelled'; created_at: string; }
interface Commission { id: string; commission_amount: number; status: 'pending' | 'paid' | 'cancelled'; created_at: string; }
interface Income { id: string; income_type: string; amount: number; period_start: string; period_end: string; created_at: string; }
interface NetworkMember {
  id: string; user_id: string; position: 'left' | 'right'; created_at: string;
  full_name: string; email: string; bv: number; cv: number;
}
interface DashboardData { wallet: WalletData; orders: Order[]; commissions: Commission[]; income: Income[]; network: NetworkMember[]; }

//main function
export default function Dashboard() {
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setRefreshing(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Auth session expired');

      const res = await fetch('/api/member/dashboard', {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (!res.ok) throw new Error('Failed to load dashboard');
      setData(await res.json());
    } catch (err: any) { 
      setError(err.message); 
    } finally { 
      setLoading(false); 
      setRefreshing(false); 
    }
  }, []);

  useEffect(() => { 
    if (isAuthenticated) fetchData(); 
  }, [isAuthenticated, fetchData]);

  const fmtCurrency = (val: number) => {
    if (isNaN(val) || !isFinite(val)) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  if (!isAuthenticated) return <AuthPrompt />;
  if (loading) return <LoadingState message="Preparing your workspace..." />;
  if (error || !data) return <ErrorState error={error} retry={fetchData} />;

  const totals = {
    commissions: data.commissions.reduce((s, c) => s + (c.commission_amount || 0), 0),
    orders: data.orders.reduce((s, o) => s + (o.total_amount || 0), 0),
  };

  return (
    <div className="min-h-screen bg-slate-50/50  space-y-8 animate-in fade-in duration-500">
      
      {/* Upper Header Section */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-emerald-600 font-semibold text-sm tracking-wide uppercase">
            <Zap className="w-4 h-4 fill-current" />
            Live Overview
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Business <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-600 to-teal-600">Dashboard</span>
          </h1>
          <p className="text-slate-500 font-medium">Welcome back! Here is what's happening today.</p>
        </div>

        <button 
          onClick={fetchData} 
          disabled={refreshing} 
          className="group relative flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-5 py-2.5 rounded-xl text-sm font-bold transition-all hover:bg-slate-50 hover:border-emerald-300 active:scale-95 shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 text-emerald-500 ${refreshing ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
          {refreshing ? 'Syncing...' : 'Refresh Data'}
        </button>
      </header>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Available Balance" 
          value={fmtCurrency(data.wallet?.available_balance || 0)} 
          icon={Wallet} 
          trend="Ready for payout"
          color="emerald"
          footer={`Locked: ${fmtCurrency(data.wallet?.locked_balance || 0)}`} 
        />
        <StatCard 
          title="Lifetime Earnings" 
          value={fmtCurrency(data.wallet?.total_earned || 0)} 
          icon={TrendingUp} 
          trend="+12.5% vs last month"
          color="amber"
          footer="Net accumulated income" 
        />
        <StatCard 
          title="Unpaid Commissions" 
          value={fmtCurrency(totals.commissions)} 
          icon={IndianRupee } 
          trend={`${data.commissions.length} items pending`}
          color="indigo"
          footer="Awaiting verification" 
        />
        <StatCard 
          title="Team Strength" 
          value={data.network.length.toString()} 
          icon={Users} 
          trend="Active Network"
          color="rose"
          footer={`${data.network.filter(m=>m.position==='left').length} Left • ${data.network.filter(m=>m.position==='right').length} Right`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Area (Left 2 Columns) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Recent Orders Section */}
          <section className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-linear-to-r from-white to-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                  <Package className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">Recent Transactions</h3>
                  <p className="text-xs text-slate-400 font-medium">Your latest 5 orders</p>
                </div>
              </div>
              <button className="text-sm font-bold text-emerald-600 hover:text-emerald-700 transition-colors">View All</button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 text-slate-400 text-[11px] uppercase tracking-widest font-bold">
                    <th className="px-6 py-4">Order Details</th>
                    <th className="px-6 py-4 text-center">Date</th>
                    <th className="px-6 py-4 text-right">Amount</th>
                    <th className="px-6 py-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.orders.length > 0 ? data.orders.slice(0, 5).map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-700 group-hover:text-emerald-600 transition-colors">{o.order_number}</p>
                        <p className="text-xs text-slate-400">ID: {o.id.slice(0,8)}</p>
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-slate-500 font-medium">
                        {format(new Date(o.created_at), 'MMM dd, yyyy')}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-800">
                        {fmtCurrency(o.total_amount)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={4}><EmptyState icon={Package} label="No orders found yet" /></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Pending Commissions Section */}
          <section className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
                  <FaRupeeSign className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">Pending Commissions</h3>
                  <p className="text-xs text-slate-400 font-medium">Earnings in verification pipe</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-amber-600">{fmtCurrency(totals.commissions)}</p>
              </div>
            </div>
            <div className="p-2">
              {data.commissions.length > 0 ? data.commissions.slice(0, 3).map((c) => (
                <div key={c.id} className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold text-xs">
                      #{c.id.slice(-3)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-700">Commission Payout</p>
                      <p className="text-xs text-slate-400">{format(new Date(c.created_at), 'PPP')}</p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <span className="font-bold text-slate-800">{fmtCurrency(c.commission_amount)}</span>
                    <StatusBadge status={c.status} />
                  </div>
                </div>
              )) : <EmptyState icon={FaRupeeSign} label="Everything is cleared!" />}
            </div>
          </section>
        </div>

        {/* Sidebar Column (Right 1 Column) */}
        <div className="space-y-8">
          
          {/* Dynamic Network Card */}
     
          <section className="bg-linear-to-br from-emerald-600 to-emerald-700 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden group">
            {/* Decorative Icon Background */}
            <div className="absolute top-0 right-0 p-8 opacity-15 group-hover:scale-110 transition-transform duration-700">
              <Users className="w-32 h-32 text-white" />
            </div>
            
            <div className="relative z-10">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <div className="p-2 bg-white/20 rounded-lg">
                  <Users className="w-5 h-5 text-white" />
                </div> 
                My Network
              </h3>
              
              <div className="space-y-4">
                {data.network.length > 0 ? data.network.slice(0, 3).map((m) => (
                  <div key={m.id} className="flex items-center gap-3 p-3 bg-white/10 rounded-2xl border border-white/10 hover:bg-white/20 transition-colors">
                    <div className={`w-2 h-10 rounded-full ${m.position === 'left' ? 'bg-sky-400' : 'bg-emerald-400'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate">{m.full_name}</p>
                      <p className="text-[10px] text-indigo-100 uppercase tracking-wider font-bold">{m.position} side</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-white">{m.bv} BV</p>
                      <p className="text-[10px] text-indigo-200">{m.cv} CV</p>
                    </div>
                  </div>
                )) : (
                  <p className="text-indigo-100 text-sm text-center py-4 italic">No members found</p>
                )}
              </div>

              <button className="w-full mt-6 py-3 bg-white text-emerald-600 hover:bg-emerald-50 rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2">
                Manage Genealogy <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* Performance Insights Card */}
          <section className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
             <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-800 tracking-tight">Analytics</h3>
             </div>
             
             <div className="space-y-6">
               <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Sales</p>
                    <p className="text-2xl font-black text-slate-800">{fmtCurrency(totals.orders)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-emerald-500">+4.2%</p>
                    <p className="text-[10px] text-slate-400">vs Prev Period</p>
                  </div>
               </div>

               <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                 <div className="h-full bg-indigo-500 rounded-full w-[65%]" />
               </div>

               <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-50 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Avg Value</p>
                    <p className="text-sm font-bold text-slate-700">
                      {fmtCurrency(data.orders.length ? totals.orders / data.orders.length : 0)}
                    </p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Conversion</p>
                    <p className="text-sm font-bold text-slate-700">12.4%</p>
                  </div>
               </div>
             </div>
          </section>

        </div>
      </div>

      {/* Modern Footer Navigation */}
      <footer className="pt-8 mt-8 border-t border-slate-200 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="flex -space-x-2">
            {[1,2,3].map(i => (
              <div key={i} className={`w-8 h-8 rounded-full border-2 border-white bg-slate-${i+2}00`} />
            ))}
          </div>
          <p className="text-xs font-medium text-slate-500">Joined by <span className="text-slate-900 font-bold">1,240+</span> members this week</p>
        </div>
        
        <div className="flex items-center gap-2 p-1 bg-white border border-slate-200 rounded-2xl shadow-sm">
          {['Wallet', 'Products', 'My-Team'].map((label) => (
            <button 
              key={label}
              onClick={() => window.location.href = `/dashboard/member/${label.toLowerCase()}`}
              className="px-6 py-2 text-xs font-bold text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
            >
              {label}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
}

// --- Sub-Components with Clean Modern Styling ---

function StatCard({ title, value, icon: Icon, color, footer, trend }: any) {
  const themes: any = {
    emerald: 'text-emerald-600 bg-emerald-50 ring-emerald-100',
    amber: 'text-amber-600 bg-amber-50 ring-amber-100',
    indigo: 'text-indigo-600 bg-indigo-50 ring-indigo-100',
    rose: 'text-rose-600 bg-rose-50 ring-rose-100',
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 group">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-lg transition-transform group-hover:scale-110 duration-300 ${themes[color]} ring-4`}>
          <Icon className="w-6 h-6" />
        </div>
        <div className="text-right">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{title}</span>
          <p className="text-2xl font-black text-slate-900 mt-1">{value}</p>
        </div>
      </div>
      <div className="mt-4 pt-4 border-t border-slate-50 flex justify-between items-center">
        <p className="text-[11px] font-bold text-slate-400">{footer}</p>
        <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-2 py-0.5 rounded-lg">{trend}</span>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: any = {
    confirmed: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    paid: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    pending: 'bg-amber-50 text-amber-600 ring-amber-100',
    cancelled: 'bg-rose-50 text-rose-600 ring-rose-100',
  };
  return (
    <span className={`text-[10px] font-black uppercase tracking-tighter px-2.5 py-1 rounded-full ring-1 ${config[status] || config.pending}`}>
      {status}
    </span>
  );
}

function EmptyState({ icon: Icon, label }: any) {
  return (
    <div className="py-12 flex flex-col items-center justify-center text-slate-400">
      <Icon className="w-12 h-12 mb-3 opacity-20" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

function AuthPrompt() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="max-w-md w-full bg-white rounded-[3rem] p-10 shadow-2xl shadow-slate-200 border border-slate-100 text-center">
        <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-8 ring-8 ring-emerald-50/50">
          <Shield className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-black text-slate-900 mb-4">Secure Access</h2>
        <p className="text-slate-500 mb-10 font-medium leading-relaxed">Please authenticate to view your sensitive business performance data.</p>
        <button
          onClick={() => window.location.href='/login'}
          className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-emerald-600 transition-all shadow-xl shadow-slate-200 active:scale-95"
        >
          Sign In Now
        </button>
      </div>
    </div>
  );
}

function ErrorState({ error, retry }: any) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="max-w-md w-full bg-white rounded-[3rem] p-10 shadow-2xl border border-rose-100 text-center">
        <div className="w-20 h-20 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mx-auto mb-8 ring-8 ring-rose-50/50">
          <LayoutDashboard className="w-10 h-10" />
        </div>
        <h3 className="text-2xl font-black text-slate-900 mb-2">Connection Lost</h3>
        <p className="text-slate-500 mb-8 font-medium">{error || "We couldn't reach the server."}</p>
        <div className="flex gap-4">
          <button onClick={retry} className="flex-1 bg-emerald-500 text-white py-4 rounded-2xl font-bold hover:bg-emerald-600 transition-all active:scale-95 shadow-lg shadow-emerald-200">
            Retry
          </button>
          <button onClick={() => window.location.href='/'} className="flex-1 bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all">
            Home
          </button>
        </div>
      </div>
    </div>
  );
}