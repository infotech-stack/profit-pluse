//app/dashboard/customer/page.tsx

'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/src/lib/auth-context';
import { supabase } from '@/src/lib/supabase-client';
import {
  Package,
  Truck,
  CreditCard,
  ShoppingBag,
  CheckCircle,
  AlertCircle,
  Image as ImageIcon,
  Gift,
  Clock as ClockIcon,
  TrendingUp,
  Zap
} from 'lucide-react';

interface OrderItem {
  quantity: number;
  product_id: string;
  unit_price: number;
  total_price: number;
  product_name?: string;
}

interface Order {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  created_at: string;
  order_items: OrderItem[];
}

interface ProductImage {
  image_url: string;
  is_primary: boolean;
}

interface Product {
  id: string;
  product_name: string;
  sku: string;
  category: string;
  description: string;
  price: number;
  compare_price: number;
  product_status: string;
  image_url?: string;
}

interface Stats {
  totalOrders: number;
  delivered: number;
  ongoing: number;
  pendingPayments: number;
}

interface DashboardData {
  recentOrders: Order[];
  recommendedProducts: Product[];
  stats: Stats;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
  }).format(amount);
};

const StatusBadge = ({ status }: { status: string }) => {
  const s = status.toLowerCase();
  const baseStyle = 'px-3 py-1 rounded-full text-xs font-semibold';
  
  if (s.includes('delivered') || s.includes('completed')) {
    return <span className={`${baseStyle} bg-emerald-100 text-emerald-800`}>{status}</span>;
  }
  if (s.includes('processing') || s.includes('shipped')) {
    return <span className={`${baseStyle} bg-amber-100 text-amber-800`}>{status}</span>;
  }
  return <span className={`${baseStyle} bg-gray-100 text-gray-800`}>{status}</span>;
};

const LoadingSpinner = () => (
  <div className="min-h-screen bg-linear-to-br from-emerald-50 to-white flex items-center justify-center">
    <div className="text-center">
      <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-500 rounded-full animate-spin mx-auto" />
      <p className="mt-4 text-sm font-semibold text-emerald-700">Loading Dashboard</p>
    </div>
  </div>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
  <div className="min-h-screen bg-linear-to-br from-emerald-50 to-white flex items-center justify-center p-6">
    <div className="max-w-md w-full text-center">
      <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <AlertCircle className="w-8 h-8" />
      </div>
      <h2 className="text-xl font-bold text-gray-900 mb-2">Unable to Load Dashboard</h2>
      <button 
        onClick={onRetry} 
        className="mt-4 px-6 py-2 bg-linear-to-r from-emerald-500 to-emerald-600 text-white rounded-lg font-semibold hover:opacity-90 transition-all"
      >
        Refresh Dashboard
      </button>
    </div>
  </div>
);

const StatCard = ({ title, value, icon: Icon, color }: { 
  title: string; 
  value: string | number; 
  icon: any;
  color: 'emerald' | 'amber';
}) => (
  <div className={`bg-white rounded-xl border p-4 ${color === 'emerald' ? 'border-emerald-100' : 'border-amber-100'}`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-600">{title}</p>
        <p className={`text-2xl font-bold mt-1 ${color === 'emerald' ? 'text-emerald-700' : 'text-amber-700'}`}>
          {value}
        </p>
      </div>
      <div className={`p-2 rounded-lg ${color === 'emerald' ? 'bg-emerald-50' : 'bg-amber-50'}`}>
        <Icon className={`w-5 h-5 ${color === 'emerald' ? 'text-emerald-600' : 'text-amber-600'}`} />
      </div>
    </div>
  </div>
);

export default function CustomerDashboard() {
  const { isAuthenticated, user } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime] = useState(new Date());

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    
    const fetchDashboard = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch(`/api/customer/dashboard?user_id=${user.id}`, {
          headers: { Authorization: `Bearer ${session?.access_token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        setDashboard(data);
      } catch (err) {
        setError('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboard();
  }, [isAuthenticated, user]);

  if (loading) return <LoadingSpinner />;
  if (error || !dashboard) return <ErrorState onRetry={() => window.location.reload()} />;

  const { recentOrders, recommendedProducts, stats } = dashboard;
  const totalSpent = recentOrders.reduce((sum, order) => sum + order.total_amount, 0);
  const formattedTime = currentTime.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  });

  return (
    <div className="min-h-screen bg-white shadow-sm mt-5">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome back, <span className="text-emerald-600">
                {user?.user_metadata?.full_name
                  ? user.user_metadata.full_name.split(' ')[0].charAt(0).toUpperCase() + 
                    user.user_metadata.full_name.split(' ')[0].slice(1).toLowerCase()
                  : 'Member'
                }
              </span>
            </h1>
              <p className="text-gray-600 mt-1">Your dashboard overview</p>
            </div>
            <div className="flex items-center gap-3 px-4 py-2 bg-white border border-emerald-100 rounded-lg shadow-sm">
              <ClockIcon className="w-4 h-4 text-emerald-600" />
              <span className="font-medium">{formattedTime}</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard 
            title="Total Orders" 
            value={stats.totalOrders} 
            icon={Package} 
            color="emerald"
          />
          <StatCard 
            title="Total Spent" 
            value={formatCurrency(totalSpent)} 
            icon={CreditCard} 
            color="amber"
          />
          <StatCard 
            title="Delivered" 
            value={stats.delivered} 
            icon={CheckCircle} 
            color="emerald"
          />
          <StatCard 
            title="In Transit" 
            value={stats.ongoing} 
            icon={Truck} 
            color="amber"
          />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Orders */}
          <div className="bg-white rounded-xl border border-emerald-100">
            <div className="px-5 py-4 border-b border-emerald-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-semibold text-gray-900">Recent Orders</h3>
                </div>
                <button className="text-sm text-emerald-600 hover:text-emerald-700">
                  View All →
                </button>
              </div>
            </div>
            <div className="p-5">
              <div className="space-y-4">
                {recentOrders.slice(0, 4).map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-3 hover:bg-emerald-50/50 rounded-lg transition-colors">
                    <div>
                      <div className="font-medium text-gray-900">#{order.order_number}</div>
                      <div className="text-sm text-gray-500 mt-1">
                        {new Date(order.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-emerald-700">{formatCurrency(order.total_amount)}</div>
                      <div className="mt-2">
                        <StatusBadge status={order.status} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recommended Products */}
          <div className="bg-white rounded-xl border border-amber-100">
            <div className="px-5 py-4 border-b border-amber-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gift className="w-5 h-5 text-amber-600" />
                  <h3 className="font-semibold text-gray-900">Recommended For You</h3>
                </div>
                <button className="text-sm text-amber-600 hover:text-amber-700">
                  View All →
                </button>
              </div>
            </div>
            <div className="p-5">
              <div className="space-y-4">
                {recommendedProducts.slice(0, 3).map((product) => (
                  <div key={product.id} className="flex items-center gap-4 p-3 hover:bg-amber-50/50 rounded-lg transition-colors">
                    <div className="w-16 h-16 bg-linear-to-br from-amber-50 to-emerald-50 rounded-lg overflow-hidden border border-amber-200">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.product_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-amber-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 truncate">{product.product_name}</h4>
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-bold text-amber-700">{formatCurrency(product.price)}</span>
                        <span className="text-xs px-2 py-1 bg-emerald-100 text-emerald-800 rounded">
                          {product.category}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-linear-to-r from-emerald-500 to-emerald-600 rounded-xl text-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Pending Payments</p>
                <p className="text-xl font-bold mt-1">{stats.pendingPayments}</p>
              </div>
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          
          <div className="bg-linear-to-r from-amber-500 to-amber-600 rounded-xl text-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Success Rate</p>
                <p className="text-xl font-bold mt-1">
                  {stats.totalOrders > 0 ? Math.round((stats.delivered / stats.totalOrders) * 100) : 0}%
                </p>
              </div>
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          
          <div className="bg-linear-to-r from-emerald-400 to-amber-500 rounded-xl text-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Avg Order Value</p>
                <p className="text-xl font-bold mt-1">
                  {formatCurrency(stats.totalOrders > 0 ? totalSpent / stats.totalOrders : 0)}
                </p>
              </div>
              <Zap className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-8 p-4 bg-linear-to-r from-emerald-50/50 to-amber-50/50 rounded-xl border border-emerald-100 text-center">
          <p className="text-sm text-emerald-700">
            Valued Customer since {new Date().getFullYear() - 1}
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-8 py-4 border-t border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center text-sm text-emerald-700">
            © {new Date().getFullYear()} Retail. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}