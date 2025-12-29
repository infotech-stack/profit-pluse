//app/dashboard/member/commissions/page.tsx
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/src/lib/auth-context';
import { 
  Search, RefreshCw, 
  TrendingUp, Clock, CheckCircle2, 
  Calendar, Receipt, Box, Users, Zap, 
  ArrowUpRight, Wallet, Printer, ShoppingCart
} from 'lucide-react';
import { supabase } from '@/src/lib/supabase-client';
import { LoadingState } from '@/app/components/common/loadingState';
import { getStatusConfig } from '@/src/lib/constants/commissionConstants';
import { formatDate, formatCurrency } from '@/src/lib/utils/commissionUtils';
import { FaRupeeSign } from 'react-icons/fa';

// --- Updated Interfaces based on your API ---
interface MemberCommissionItem {
  id: string;
  commission_amount: number;
  level: number;
  status: 'pending' | 'paid' | 'cancelled';
  created_at: string;
  order_id: string | null;
  orders: {
    id: string;
    order_number: string;
    total_amount: number;
    status: string;
    created_at: string;
  };
  order_items: Array<{
    id: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    products: {
      product_name: string;
      product_images: Array<{ image_url: string }>;
    };
  }>;
  customer: {
    id: string;
    email: string;
    full_name: string;
    phone?: string;
    avatar_url?: string;
  };
}

interface CommissionSummary {
  totalCommission: number;
  pendingCommission: number;
  paidCommission: number;
  totalOrders: number;
  totalCustomers: number;
}

export default function MemberCommissionsPage() {
  const { user } = useAuth();
  const [commissions, setCommissions] = useState<MemberCommissionItem[]>([]);
  const [summary, setSummary] = useState<CommissionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'paid' | 'cancelled'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchCommissions = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch('/api/member/commissions', {
        headers: { 'Authorization': `Bearer ${session.access_token}` },
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const data = await response.json();
      if (data.success) {
        setCommissions(data.commissions || []);
        setSummary(data.summary || null);
      }
    } catch (error) {
      console.error('Error fetching commissions:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCommissions(); }, [fetchCommissions]);

  // Handle Invoice Printing
  const handlePrintInvoice = (commission: MemberCommissionItem) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const itemsHtml = commission.order_items.map(item => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.products.product_name}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">₹${item.unit_price}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">₹${item.total_price}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice - ${commission.orders.order_number}</title>
          <style>
            body { font-family: sans-serif; color: #333; padding: 40px; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #10b981; padding-bottom: 20px; }
            .details { margin: 40px 0; display: flex; justify-content: space-between; }
            table { width: 100%; border-collapse: collapse; }
            th { background: #f9fafb; text-align: left; padding: 12px; border-bottom: 2px solid #eee; }
            .total { text-align: right; margin-top: 30px; font-size: 1.2rem; font-weight: bold; }
            .footer { margin-top: 50px; font-size: 0.8rem; color: #999; text-align: center; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div><h1>INVOICE</h1><p># ${commission.orders.order_number}</p></div>
            <div style="text-align: right;"><h2 style="color: #10b981;">Commission Receipt</h2><p>${formatDate(commission.created_at)}</p></div>
          </div>
          <div class="details">
            <div><strong>Billed To:</strong><p>${commission.customer.full_name}<br>${commission.customer.email}<br>${commission.customer.phone || ''}</p></div>
            <div style="text-align: right;"><strong>Commission Level:</strong><p>Level ${commission.level}</p><strong>Earnings:</strong><p>₹${commission.commission_amount}</p></div>
          </div>
          <table>
            <thead><tr><th>Product Name</th><th style="text-align: center;">Qty</th><th style="text-align: right;">Unit Price</th><th style="text-align: right;">Total</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <div class="total">Order Total: ₹${commission.orders.total_amount}</div>
      
          <script>window.onload = function() { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const filteredCommissions = useMemo(() => {
    let filtered = commissions.filter(c => activeTab === 'all' ? true : c.status === activeTab);
    if (searchTerm) {
      filtered = filtered.filter(c => 
        c.customer?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.orders?.order_number?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    return [...filtered].sort((a, b) => 
      sortBy === 'date' 
        ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        : b.commission_amount - a.commission_amount
    );
  }, [commissions, activeTab, sortBy, searchTerm]);

  if (loading) return <LoadingState message="Processing Ledger..." />;

  return (
    <div className="min-h-screen space-y-8 animate-in fade-in duration-500 pb-12">
      
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-500 font-bold text-xs tracking-widest uppercase">
            <TrendingUp className="w-4 h-4" />
            Revenue Ledger
          </div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">
            Commission <span className="text-emerald-600">Dashboard</span>
          </h1>
          <p className="text-gray-500 font-medium">Track item-wise sales and your multi-level earnings.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
            <input
              type="text"
              placeholder="Search by name or order #"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-bold focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all w-64 shadow-sm"
            />
          </div>
          <button onClick={fetchCommissions} className="p-3 bg-white border border-gray-200 text-gray-600 rounded-2xl hover:text-emerald-600 hover:border-emerald-200 transition-all shadow-sm">
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Stats */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <SummaryStat title="Total Earnings" value={formatCurrency(summary.totalCommission, 'INR', 0, 0)} icon={Wallet} color="emerald" footer={`From ${summary.totalOrders} items`} />
          <SummaryStat title="In Review" value={formatCurrency(summary.pendingCommission, 'INR', 0, 0)} icon={Clock} color="amber" footer="Verification pending" />
          <SummaryStat title="Cleared" value={formatCurrency(summary.paidCommission, 'INR', 0, 0)} icon={CheckCircle2} color="indigo" footer="Added to wallet" />
          <SummaryStat title="Customers" value={summary.totalCustomers.toString()} icon={Users} color="rose" footer="Direct & Indirect" />
        </div>
      )}

      {/* Content */}
      <div className="space-y-6">
        <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-3 flex flex-col lg:flex-row justify-between items-center gap-4">
          <div className="flex p-1 bg-gray-50 rounded-2xl gap-1 w-full lg:w-auto">
            {(['all', 'pending', 'paid', 'cancelled'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 lg:flex-none px-6 py-2.5 rounded-xl text-xs font-black transition-all uppercase tracking-widest ${
                  activeTab === tab ? 'bg-amber-100 text-amber-700 shadow-sm border border-gray-100' : 'text-gray-400 hover:text-emerald-600'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'amount')}
            className="bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm font-bold text-gray-700 outline-none shadow-sm"
          >
            <option value="date">Newest First</option>
            <option value="amount">Highest Profit</option>
          </select>
        </section>

        <div className="space-y-4">
          {filteredCommissions.length === 0 ? (
            <EmptyState activeTab={activeTab} searchTerm={searchTerm} />
          ) : (
            filteredCommissions.map((commission) => (
              <CommissionCard key={commission.id} commission={commission} onPrint={() => handlePrintInvoice(commission)} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// --- Sub Components ---

function SummaryStat({ title, value, icon: Icon, color, footer }: any) {
  const colorMap: any = {
    emerald: 'text-emerald-600 bg-emerald-50',
    amber: 'text-amber-600 bg-amber-50',
    indigo: 'text-indigo-600 bg-indigo-50',
    rose: 'text-rose-600 bg-rose-50',
  };
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm group hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-2xl ${colorMap[color]}`}><Icon className="w-6 h-6" /></div>
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{title}</p>
          <p className="text-2xl font-black text-gray-900 mt-1">{value}</p>
        </div>
      </div>
      <div className="pt-4 border-t border-gray-50 flex items-center gap-2">
        <Zap className={`w-3 h-3 ${colorMap[color].split(' ')[0]}`} />
        <p className="text-[11px] font-bold text-gray-400">{footer}</p>
      </div>
    </div>
  );
}

function CommissionCard({ commission, onPrint }: { commission: MemberCommissionItem; onPrint: () => void }) {
  const statusConfig = getStatusConfig(commission.status);
  
  // Handling multiple items or first item based on your API
  const mainItem = commission.order_items[0];
  const productImage = mainItem?.products?.product_images?.[0]?.image_url;

  return (
    <div className="group bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:border-emerald-100 transition-all duration-500 overflow-hidden">
      <div className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center gap-8">
          
          {/* Customer Section */}
          <div className="flex items-center gap-4 lg:w-1/4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 overflow-hidden shrink-0 flex items-center justify-center font-bold text-emerald-600">
              {commission.customer.full_name.charAt(0)}
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-gray-900 truncate group-hover:text-emerald-600 transition-colors">{commission.customer.full_name}</h4>
              <p className="text-xs text-gray-400 truncate">{commission.customer.email}</p>
            </div>
          </div>

          {/* Product & Qty Section */}
          <div className="flex-1 flex items-center gap-5">
            <div className="w-16 h-16 bg-gray-50 rounded-xl border border-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
              {productImage ? (
                <img src={productImage} className="w-full h-full object-cover" alt="Product" />
              ) : (
                <Box className="w-6 h-6 text-gray-300" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Order #{commission.orders.order_number}</p>
                <div className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded text-[10px] font-bold text-gray-500">
                  <ShoppingCart className="w-3 h-3" /> Qty: {mainItem?.quantity}
                </div>
              </div>
              <p className="text-sm font-bold text-gray-800 line-clamp-1">{mainItem?.products.product_name}</p>
              <div className="flex gap-4 text-[10px] font-bold text-gray-400">
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(commission.created_at)}</span>
                <span className="flex items-center gap-1"><FaRupeeSign className="w-2.5 h-2.5" /> Order: ₹{commission.orders.total_amount}</span>
              </div>
            </div>
          </div>

          {/* Earnings Section */}
          <div className="lg:w-1/4 flex items-center justify-between lg:justify-end gap-6 border-t lg:border-none pt-4 lg:pt-0">
            <div className="text-left lg:text-right">
              <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Your Profit</p>
              <h3 className="text-2xl font-black text-gray-900">₹{commission.commission_amount}</h3>
            </div>
            <div className="flex flex-col items-end gap-1.5">
               <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-[10px] font-black uppercase border border-emerald-100">
                Lvl {commission.level}
              </span>
              <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase border ${statusConfig.badge} shadow-sm`}>
                {statusConfig.label}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-6 py-3 bg-gray-50/50 border-t border-gray-50 flex justify-between items-center group-hover:bg-white transition-colors">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
          {statusConfig.message}
        </p>
        <div className="flex items-center gap-4">
          <button onClick={onPrint} className="flex items-center gap-1.5 text-[10px] font-black text-amber-600 uppercase hover:text-amber-700 transition-colors">
            <Printer className="w-3 h-3" /> Print Invoice
          </button>
      
        </div>
      </div>
    </div>
  );
}

function EmptyState({ activeTab, searchTerm }: any) {
  return (
    <div className="bg-white rounded-[3rem] border-2 border-dashed border-gray-100 p-20 flex flex-col items-center justify-center text-center">
      <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mb-6"><Receipt className="w-10 h-10 text-gray-200" /></div>
      <h3 className="text-xl font-black text-gray-900 mb-2">No Commissions Found</h3>
      <p className="text-gray-400 max-w-sm mb-8 text-sm font-medium">
        {searchTerm ? "No records match this query." : "Start sharing products to see your earnings grow!"}
      </p>
      <button onClick={() => window.location.href='/dashboard/member/products'} className="px-10 py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-gray-900 shadow-lg shadow-emerald-100 flex items-center gap-2">
        Browse Products <ArrowUpRight className="w-5 h-5" />
      </button>
    </div>
  );
}