//app/dashboard/customer/orders/page.tsx

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/src/lib/auth-context';
import { 
  FiPackage, 
  FiRefreshCw,
  FiCheck,
  FiClock,
  FiTruck,
  FiChevronDown,
  FiChevronUp,
  FiEye,
  FiChevronLeft,
  FiChevronRight
} from 'react-icons/fi';
import { 
  CheckCircle,
  Truck,
  Calendar,
  DollarSign
} from 'lucide-react';
import { supabase } from '@/src/lib/supabase-client';

// --- Interfaces ---
interface OrderItem {
  id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  products: {
    product_name: string;
    product_images: Array<{ image_url: string }>;
  };
}

interface OrderAddress {
  address_line1: string;
  city: string;
  state: string;
  country: string;
}

interface Order {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  created_at: string;
  address_summary: OrderAddress | null;
  order_items: OrderItem[];
}

interface OrdersResponse {
  success: boolean;
  orders: Order[];
  count: number;
}

// --- Status Configuration ---
const STATUS_CONFIG = {
  processing: {
    label: 'Processing',
    icon: <FiClock className="w-4 h-4" />,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
    dot: 'bg-amber-500',
    step: 1
  },
  pending: {
    label: 'Pending',
    icon: <FiClock className="w-4 h-4" />,
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
    dot: 'bg-amber-500',
    step: 1
  },
  confirmed: {
    label: 'Confirmed',
    icon: <FiCheck className="w-4 h-4" />,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-100',
    dot: 'bg-emerald-500',
    step: 2
  },
  shipped: {
    label: 'Shipped',
    icon: <FiTruck className="w-4 h-4" />,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-100',
    dot: 'bg-emerald-500',
    step: 3
  },
  delivered: {
    label: 'Delivered',
    icon: <CheckCircle className="w-4 h-4" />,
    color: 'text-emerald-700',
    bg: 'bg-emerald-100',
    border: 'border-emerald-200',
    dot: 'bg-emerald-600',
    step: 4
  }
} as const;

const getStatusConfig = (status: string) => {
  const normalizedStatus = status.toLowerCase();
  return STATUS_CONFIG[normalizedStatus as keyof typeof STATUS_CONFIG] || {
    label: 'Processing',
    icon: <FiClock className="w-4 h-4" />,
    color: 'text-gray-600',
    bg: 'bg-gray-50',
    border: 'border-gray-200',
    dot: 'bg-gray-500',
    step: 1
  };
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

export default function OrdersPage() {
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ordersPerPage = 5;

  useEffect(() => {
    if (isAuthenticated) fetchOrders();
  }, [isAuthenticated]);

  const fetchOrders = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const response = await fetch('/api/orders', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data: OrdersResponse = await response.json();
      if (data.success) setOrders(data.orders);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const toggleOrderExpand = (orderId: string) => {
    setExpandedOrder(expandedOrder === orderId ? null : orderId);
  };

  const filteredOrders = selectedStatus === 'all' 
    ? orders 
    : orders.filter(order => order.status === selectedStatus);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  };

  const getProgressPercentage = (status: string) => {
    const statusSteps = ['processing', 'pending', 'confirmed', 'shipped', 'delivered'];
    const step = getStatusConfig(status).step;
    return Math.round((step / 4) * 100);
  };

  // Pagination
  const indexOfLastOrder = currentPage * ordersPerPage;
  const indexOfFirstOrder = indexOfLastOrder - ordersPerPage;
  const currentOrders = filteredOrders.slice(indexOfFirstOrder, indexOfLastOrder);
  const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="min-h-screen mt-5 shadow-sm bg-white">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                My <span className='text-emerald-600'>Orders</span>
              </h1>
              <div className="flex items-center gap-3 text-sm text-gray-600 mt-2">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-emerald-500" />
                  Last 30 Days
                </span>
                <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                <span className="flex items-center gap-1">
                  <DollarSign className="w-4 h-4 text-amber-500" />
                  {formatCurrency(orders.reduce((sum, order) => sum + order.total_amount, 0))} total
                </span>
              </div>
            </div>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
            >
              <FiRefreshCw className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <StatCard 
            title="Total Orders" 
            value={orders.length} 
            color="emerald"
          />
          <StatCard 
            title="Active Orders" 
            value={orders.filter(o => ['processing', 'pending', 'confirmed', 'shipped'].includes(o.status)).length} 
            color="amber"
          />
          <StatCard 
            title="Delivered" 
            value={orders.filter(o => o.status === 'delivered').length} 
            color="emerald"
          />
          <StatCard 
            title="Total Value" 
            value={formatCurrency(orders.reduce((sum, order) => sum + order.total_amount, 0))} 
            color="amber"
          />
        </div>

        {/* Status Filters */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-2">
            <StatusFilterButton 
              label="All Orders"
              count={orders.length}
              active={selectedStatus === 'all'}
              onClick={() => setSelectedStatus('all')}
            />
            {Object.entries(STATUS_CONFIG).map(([key, config]) => {
              const count = orders.filter(o => o.status.toLowerCase() === key).length;
              return (
                <StatusFilterButton 
                  key={key}
                  label={config.label}
                  count={count}
                  active={selectedStatus === key}
                  onClick={() => setSelectedStatus(key)}
                />
              );
            })}
          </div>
        </div>

        {/* Orders List */}
        {currentOrders.length === 0 ? (
          <EmptyState isFilter={selectedStatus !== 'all'} onClear={() => setSelectedStatus('all')} />
        ) : (
          <div className="space-y-4">
            {currentOrders.map((order) => {
              const statusConfig = getStatusConfig(order.status);
              const isExpanded = expandedOrder === order.id;
              const progressPercentage = getProgressPercentage(order.status);
              
              return (
                <div 
                  key={order.id} 
                  className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-sm transition-shadow"
                >
                  {/* Order Header */}
                  <div className="p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className={`p-3 rounded-lg ${statusConfig.bg} ${statusConfig.border}`}>
                          {statusConfig.icon}
                        </div>
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-bold text-gray-900">Order #{order.order_number}</h3>
                            <span className={`text-sm px-3 py-1 rounded-full ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border}`}>
                              {statusConfig.label}
                            </span>
                          </div>
                          <div className="text-sm text-gray-600">
                            {formatDate(order.created_at)} • {order.order_items.length} items
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <div className="text-sm text-gray-500">Total</div>
                          <div className="text-xl font-bold text-emerald-700">
                            {formatCurrency(order.total_amount)}
                          </div>
                        </div>
                        
                        <button
                          onClick={() => toggleOrderExpand(order.id)}
                          className={`p-2 rounded-lg border border-slate-200 ${isExpanded ? 'bg-emerald-600 text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                        >
                          {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-6">
                      <div className="flex justify-between text-sm text-gray-600 mb-2">
                        <span>Order Progress</span>
                        <span className="font-medium text-emerald-600">{progressPercentage}%</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${statusConfig.dot === 'bg-emerald-600' ? 'bg-emerald-600' : 'bg-amber-500'}`}
                          style={{ width: `${progressPercentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Expandable Content */}
                  {isExpanded && (
                    <div className="border-t border-gray-100 bg-gray-50 p-4">
                      <div className="grid md:grid-cols-3 gap-6">
                        <div className="md:col-span-2">
                          <h4 className="font-semibold text-gray-900 mb-4">Order Items</h4>
                          <div className="space-y-3">
                            {order.order_items.map((item, idx) => (
                              <div key={idx} className="flex items-center gap-4 p-3 bg-white rounded-lg border border-gray-200">
                                <div className="w-16 h-16 rounded-lg bg-gray-100 overflow-hidden">
                                  <img 
                                    src={item.products.product_images?.[0]?.image_url || '/api/placeholder/100/100'} 
                                    alt="" 
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="flex-1">
                                  <h5 className="font-medium text-gray-900">{item.products.product_name}</h5>
                                  <div className="text-sm text-gray-600 mt-1">
                                    Quantity: {item.quantity} • {formatCurrency(item.unit_price)} each
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-bold text-emerald-700">
                                    {formatCurrency(item.total_price)}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-semibold text-gray-900 mb-4">Shipping Details</h4>
                          <div className="bg-white p-4 rounded-lg border border-emerald-100 mb-4">
                            {order.address_summary ? (
                              <div className="space-y-2">
                                <p className="font-medium text-gray-900">{order.address_summary.address_line1}</p>
                                <p className="text-gray-600">{order.address_summary.city}, {order.address_summary.state}</p>
                                <p className="text-emerald-600">{order.address_summary.country}</p>
                              </div>
                            ) : (
                              <p className="text-gray-400 italic">No address available</p>
                            )}
                          </div>
                          
                          
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-between">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  <FiChevronLeft />
                  Previous
                </button>
                
                <div className="flex items-center gap-2">
                  {[...Array(totalPages)].map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-8 h-8 rounded-lg text-sm ${currentPage === i + 1 ? 'bg-emerald-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                  <FiChevronRight />
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

// --- Sub Components ---

const StatCard = ({ title, value, color }: { 
  title: string; 
  value: string | number;
  color: 'emerald' | 'amber';
}) => (
  <div className={`bg-white rounded-xl border p-4 ${color === 'emerald' ? 'border-emerald-100' : 'border-amber-100'}`}>
    <div>
      <p className="text-sm text-gray-600">{title}</p>
      <p className={`text-2xl font-bold mt-1 ${color === 'emerald' ? 'text-emerald-700' : 'text-amber-700'}`}>
        {value}
      </p>
    </div>
  </div>
);

const StatusFilterButton = ({ label, count, active, onClick }: { 
  label: string; 
  count: number; 
  active: boolean; 
  onClick: () => void 
}) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
      active 
        ? 'bg-emerald-600 text-white' 
        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
    }`}
  >
    {label} ({count})
  </button>
);

const EmptyState = ({ isFilter, onClear }: { isFilter: boolean, onClear: () => void }) => (
  <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
    <div className="w-20 h-20 mx-auto mb-5 bg-emerald-50 rounded-full flex items-center justify-center">
      <FiPackage className="text-3xl text-emerald-500" />
    </div>
    <h3 className="text-xl font-bold text-gray-900 mb-2">
      {isFilter ? "No matching orders found" : "No orders yet"}
    </h3>
    <p className="text-gray-600 mb-6">
      {isFilter 
        ? "No orders match your selected filter." 
        : "Start shopping to see your orders here."}
    </p>
    <button 
      onClick={isFilter ? onClear : () => window.location.href = '/'} 
      className={`px-6 py-2.5 rounded-lg font-medium ${
        isFilter 
          ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
          : 'bg-amber-600 text-white hover:bg-amber-700'
      }`}
    >
      {isFilter ? 'View All Orders' : 'Start Shopping'}
    </button>
  </div>
);

const LoadingSkeleton = () => (
  <div className="min-h-screen bg-white py-6">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div className="space-y-2">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="h-4 bg-gray-200 rounded w-32" />
        </div>
        <div className="h-10 bg-gray-200 rounded w-32" />
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 bg-gray-200 rounded-xl" />
        ))}
      </div>
      
      <div className="flex gap-2 mb-6">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-10 bg-gray-200 rounded-lg w-28" />
        ))}
      </div>
      
      {[...Array(3)].map((_, i) => (
        <div key={i} className="h-32 bg-gray-200 rounded-xl" />
      ))}
    </div>
  </div>
);