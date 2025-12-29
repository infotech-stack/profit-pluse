// app/driver/orders/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  FiPackage, FiCheckCircle, FiClock, FiXCircle, FiMapPin,
  FiUser, FiAlertTriangle, FiNavigation, FiPhone,
  FiChevronDown, FiChevronUp, FiCalendar, FiTruck, FiInfo,
  FiArrowRight, FiEye, FiExternalLink
} from 'react-icons/fi';
import { useDriverDashboard } from '@/src/hooks/useDriverDashboard';
import { LoadingState } from '@/app/components/common/loadingState';
import clsx from 'clsx';
import { FaIndianRupeeSign } from 'react-icons/fa6';
import { Target, Shield, Star } from 'lucide-react';

export default function DriverOrdersPage() {
  const router = useRouter();
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  
  const {
    assignments, completedDeliveries, loading, updateAssignmentStatus,
    formatTime, formatDate, formatCurrency, driverProfile
  } = useDriverDashboard();

  useEffect(() => {
    if (loading) return;
    // Focus search input when component loads
    const searchInput = document.getElementById('search-orders');
    if (searchInput) {
      setTimeout(() => {
        searchInput.focus();
      }, 100);
    }
  }, [loading]);

  const openDirections = (address: any) => {
    if (!address) return;
    const query = encodeURIComponent(`${address.address_line1}, ${address.city}, ${address.postal_code}`);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${query}`, '_blank');
  };

  if (loading) return <LoadingState message="Loading orders..." fullScreen />;

  // Get action buttons based on current status
  const getActionButtons = (assignment: any) => {
    const actions = [];
    
    switch (assignment.status) {
      case 'assigned':
        actions.push(
          { label: 'Accept Order', status: 'accepted', color: 'emerald' },
          { label: 'Reject Order', status: 'rejected', color: 'red' }
        );
        break;
      case 'accepted':
        actions.push(
          { label: 'Pick Up Order', status: 'picked_up', color: 'amber' },
          { label: 'Cancel Order', status: 'cancelled', color: 'red' }
        );
        break;
      case 'picked_up':
        actions.push(
          { label: 'Mark as Delivered', status: 'delivered', color: 'emerald' },
          { label: 'Report Issue', status: 'reported', color: 'red' }
        );
        break;
    }
    
    return actions;
  };

  // Sort assignments by assigned_at (latest first)
  const sortedAssignments = [...assignments].sort((a, b) => 
    new Date(b.assigned_at).getTime() - new Date(a.assigned_at).getTime()
  );

  // Sort completed deliveries by delivery time (latest first)
  const sortedCompleted = [...completedDeliveries].sort((a, b) => 
    new Date(b.delivery_time || b.assigned_at).getTime() - new Date(a.delivery_time || a.assigned_at).getTime()
  );

  // Filter items based on search and status filter
  const filterItems = (items: any[]) => {
    return items.filter(item => {
      // Search filter
      const matchesSearch = searchQuery === '' || 
        item.order?.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.address?.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.user?.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Status filter
      const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
      
      return matchesSearch && matchesStatus;
    });
  };

  const filteredActiveItems = filterItems(sortedAssignments);
  const filteredCompletedItems = filterItems(sortedCompleted);

  const currentItems = activeTab === 'active' ? filteredActiveItems : filteredCompletedItems;

  const toggleRow = (id: string) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const getStatusConfig = (status: string) => {
    const configs = {
      assigned: { 
        color: 'blue', 
        bg: 'bg-blue-50', 
        text: 'text-blue-700',
        border: 'border-blue-100',
        icon: <FiClock className="w-4 h-4" />
      },
      accepted: { 
        color: 'emerald', 
        bg: 'bg-emerald-50', 
        text: 'text-emerald-700',
        border: 'border-emerald-100',
        icon: <FiCheckCircle className="w-4 h-4" />
      },
      picked_up: { 
        color: 'amber', 
        bg: 'bg-amber-50', 
        text: 'text-amber-700',
        border: 'border-amber-100',
        icon: <FiPackage className="w-4 h-4" />
      },
      delivered: { 
        color: 'emerald', 
        bg: 'bg-emerald-50', 
        text: 'text-emerald-700',
        border: 'border-emerald-100',
        icon: <FiCheckCircle className="w-4 h-4" />
      },
      rejected: { 
        color: 'red', 
        bg: 'bg-red-50', 
        text: 'text-red-700',
        border: 'border-red-100',
        icon: <FiXCircle className="w-4 h-4" />
      },
      cancelled: { 
        color: 'red', 
        bg: 'bg-red-50', 
        text: 'text-red-700',
        border: 'border-red-100',
        icon: <FiXCircle className="w-4 h-4" />
      },
      default: { 
        color: 'gray', 
        bg: 'bg-gray-50', 
        text: 'text-gray-700',
        border: 'border-gray-100',
        icon: <FiInfo className="w-4 h-4" />
      }
    };

    return configs[status as keyof typeof configs] || configs.default;
  };

  // Stats calculations
  const totalOrders = assignments.length + completedDeliveries.length;
  const completedCount = completedDeliveries.length;
  const successRate = completedCount > 0 
    ? Math.round((completedDeliveries.filter(d => d.status === 'delivered').length / completedCount) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-3">
                <div className="relative">
                  <div className="h-2.5 w-2.5 bg-emerald-500 rounded-full animate-pulse" />
                  <div className="absolute inset-0 h-2.5 w-2.5 bg-emerald-500 rounded-full animate-ping opacity-60" />
                </div>
                <span className="text-sm font-medium text-gray-600">ORDER MANAGEMENT</span>
              </div>
              
              <div>
                <h1 className="text-3xl lg:text-3xl font-bold text-gray-900">
                  My <span className='text-emerald-700'>Orders</span>
                </h1>
                <p className="text-gray-500 mt-2">Track and manage all your delivery assignments</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="bg-white px-5 py-4 rounded-xl shadow-sm border border-gray-200">
                <div className="flex items-center gap-4">
                  <div className="h-11 w-11 rounded-lg bg-gray-50 flex items-center justify-center">
                    <FiTruck className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">TOTAL ORDERS</p>
                    <p className="text-lg font-semibold text-gray-900 mt-1">{totalOrders}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              icon={FiPackage}
              title="Active Orders"
              value={assignments.length.toString()}
              change="+3 this week"
              trend="up"
              accentColor="emerald"
              delay={0}
            />
            <StatCard
              icon={FiCheckCircle}
              title="Completed"
              value={completedCount.toString()}
              subtitle={`${successRate}% success rate`}
              trend="up"
              accentColor="blue"
              delay={0.1}
            />
            <StatCard
              icon={FiClock}
              title="Avg. Delivery Time"
              value="32 min"
              change="-5 min vs last week"
              trend="up"
              accentColor="amber"
              delay={0.2}
            />
            <StatCard
              icon={Target}
              title="On-time Rate"
              value={`${successRate}%`}
              change="+2.4% this week"
              trend="up"
              accentColor="violet"
              delay={0.3}
            />
          </div>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          {/* Filters and Tabs */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
              <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
                <button
                  onClick={() => setActiveTab('active')}
                  className={clsx(
                    "px-6 py-2.5 rounded-md text-sm font-medium transition-all",
                    activeTab === 'active' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  Active ({assignments.length})
                </button>
                <button
                  onClick={() => setActiveTab('completed')}
                  className={clsx(
                    "px-6 py-2.5 rounded-md text-sm font-medium transition-all",
                    activeTab === 'completed' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  History ({completedDeliveries.length})
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                {/* Search Input */}
                <div className="relative">
                  <input
                    id="search-orders"
                    type="text"
                    placeholder="Search orders, customer, location..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-full sm:w-64"
                  />
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                    <FiEye className="w-4 h-4" />
                  </div>
                </div>

                {/* Status Filter */}
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="all">All Status</option>
                  <option value="assigned">Assigned</option>
                  <option value="accepted">Accepted</option>
                  <option value="picked_up">Picked Up</option>
                  <option value="delivered">Delivered</option>
                </select>
              </div>
            </div>

            {/* Orders List */}
            <div className="space-y-3">
              {currentItems.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-200">
                    <FiPackage className="w-10 h-10 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No {activeTab === 'active' ? 'active' : 'completed'} orders found
                  </h3>
                  <p className="text-gray-500 mb-6 max-w-sm mx-auto text-sm">
                    {searchQuery || filterStatus !== 'all'
                      ? "Try adjusting your search or filter criteria"
                      : activeTab === 'active'
                        ? "You don't have any active orders at the moment. New assignments will appear here."
                        : "Your completed deliveries history will appear here."}
                  </p>
                  {(searchQuery || filterStatus !== 'all') && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setFilterStatus('all');
                      }}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors text-sm"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                currentItems.map((item, index) => {
                  const statusConfig = getStatusConfig(item.status);
                  const actions = getActionButtons(item);
                  
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                      className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                    >
                      {/* Row Header */}
                      <div 
                        className="p-5 flex items-center justify-between cursor-pointer hover:bg-white/50 transition-colors"
                        onClick={() => toggleRow(item.id)}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`h-12 w-12 rounded-lg ${statusConfig.bg} border ${statusConfig.border} flex items-center justify-center`}>
                            <span className={statusConfig.text}>
                              {statusConfig.icon}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="text-base font-semibold text-gray-900">
                                Order #{item.order?.order_number}
                              </h3>
                              <span className={clsx(
                                "text-[10px] font-bold uppercase px-2 py-1 rounded-full border",
                                statusConfig.bg,
                                statusConfig.border,
                                statusConfig.text
                              )}>
                                {item.status.replace('_', ' ')}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              <span className="flex items-center gap-1">
                                <FiCalendar className="w-3 h-3" /> 
                                {formatDate(item.assigned_at, { includeTime: true })}
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <FiMapPin className="w-3 h-3" /> 
                                {item.address?.city || 'Unknown Location'}
                              </span>
                              <span>•</span>
                              <span className="font-medium text-gray-700 flex items-center">
                                <FaIndianRupeeSign className="w-3 h-3 mr-0.5" />
                                {formatCurrency(item.order?.total_amount)}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4">
                          {/* Action buttons for active orders */}
                          {activeTab === 'active' && actions.length > 0 && (
                            <div className="hidden md:flex gap-2">
                              {actions.map((btn, idx) => (
                                <button
                                  key={idx}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateAssignmentStatus(item.id, btn.status);
                                  }}
                                  className={clsx(
                                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                                    idx === 0 
                                      ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
                                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                                  )}
                                >
                                  {btn.label}
                                </button>
                              ))}
                            </div>
                          )}
                          
                          <div className="h-8 w-8 rounded-full bg-white border border-gray-300 flex items-center justify-center text-gray-500 hover:bg-gray-50">
                            {expandedRow === item.id ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
                          </div>
                        </div>
                      </div>

                      {/* Expandable Details */}
                      {expandedRow === item.id && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="border-t border-gray-200"
                        >
                          <div className="p-5">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                              {/* Left Column: Order Details */}
                              <div className="space-y-6">
                                <div>
                                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Order Details</h4>
                                  <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
                                    <div className="flex justify-between items-center">
                                      <span className="text-sm text-gray-600">Order Number</span>
                                      <span className="text-sm font-medium text-gray-900">#{item.order?.order_number}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-sm text-gray-600">Total Amount</span>
                                      <span className="text-sm font-bold text-gray-900 flex items-center">
                                        <FaIndianRupeeSign className="w-3 h-3 mr-1" />
                                        {formatCurrency(item.order?.total_amount)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-sm text-gray-600">Assigned At</span>
                                      <span className="text-sm font-medium text-gray-900">{formatTime(item.assigned_at)}</span>
                                    </div>
                                    {item.driver_accepted_at && (
                                      <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Accepted At</span>
                                        <span className="text-sm font-medium text-gray-900">{formatTime(item.driver_accepted_at)}</span>
                                      </div>
                                    )}
                                    {item.delivery_time && (
                                      <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Delivered At</span>
                                        <span className="text-sm font-medium text-gray-900">{formatTime(item.delivery_time)}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Customer Info */}
                                <div>
                                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Customer Details</h4>
                                  <div className="bg-white rounded-lg border border-gray-200 p-4">
                                    <div className="flex items-center gap-3 mb-3">
                                      <div className="h-10 w-10 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center">
                                        <FiUser className="w-4 h-4 text-gray-600" />
                                      </div>
                                      <div>
                                        <p className="text-sm font-semibold text-gray-900">{item.user?.full_name || 'Customer'}</p>
                                        <p className="text-xs text-gray-500">{item.user?.phone || 'No phone provided'}</p>
                                      </div>
                                    </div>
                                    {item.user?.email && (
                                      <p className="text-sm text-gray-600">{item.user.email}</p>
                                    )}
                                    {item.user?.phone && (
                                      <a
                                        href={`tel:${item.user.phone}`}
                                        className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium hover:bg-emerald-100 transition-colors"
                                      >
                                        <FiPhone className="w-3 h-3" />
                                        Call Customer
                                      </a>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Right Column: Delivery Details */}
                              <div className="space-y-6">
                                {/* Delivery Address */}
                                <div>
                                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Delivery Address</h4>
                                  <div className="bg-white rounded-lg border border-gray-200 p-4">
                                    <div className="flex items-start gap-3 mb-4">
                                      <div className="h-10 w-10 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center shrink-0">
                                        <FiMapPin className="w-4 h-4 text-gray-600" />
                                      </div>
                                      <div>
                                        <p className="text-sm font-medium text-gray-900 mb-1">{item.address?.address_line1}</p>
                                        {item.address?.address_line2 && (
                                          <p className="text-sm font-medium text-gray-900 mb-1">{item.address.address_line2}</p>
                                        )}
                                        <p className="text-sm text-gray-600">
                                          {item.address?.city}, {item.address?.state} - {item.address?.postal_code}
                                        </p>
                                        <p className="text-sm text-gray-600">{item.address?.country}</p>
                                      </div>
                                    </div>
                                    {item.address && (
                                      <button
                                        onClick={() => openDirections(item.address)}
                                        className="w-full py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:border-emerald-500 hover:text-emerald-600 flex items-center justify-center gap-2 hover:bg-emerald-50 transition-colors"
                                      >
                                        <FiNavigation className="w-4 h-4" /> 
                                        Get Directions
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {/* Notes */}
                                {item.notes && (
                                  <div>
                                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Delivery Instructions</h4>
                                    <div className="bg-amber-50 rounded-lg border border-amber-200 p-4">
                                      <div className="flex items-start gap-3">
                                        <div className="h-10 w-10 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                                          <FiAlertTriangle className="w-4 h-4 text-amber-700" />
                                        </div>
                                        <p className="text-sm text-amber-800">{item.notes}</p>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Order Items */}
                                {Array.isArray(item.order?.order_items) && item.order.order_items.length > 0 && (
                                  <div>
                                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                                      Items ({item.order.order_items.length})
                                    </h4>
                                    <div className="space-y-2">
                                      {item.order.order_items.map((orderItem: any) => (
                                        <div key={orderItem.id} className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                                          <div>
                                            <p className="text-sm font-medium text-gray-900">{orderItem.product_details?.name}</p>
                                            <p className="text-xs text-gray-500">
                                              Qty: {orderItem.quantity} × 
                                              <span className="flex items-center">
                                                <FaIndianRupeeSign className="w-3 h-3 mr-0.5" />
                                                {formatCurrency(orderItem.unit_price)}
                                              </span>
                                            </p>
                                          </div>
                                          <p className="text-sm font-bold text-gray-900 flex items-center">
                                            <FaIndianRupeeSign className="w-3 h-3 mr-1" />
                                            {formatCurrency(orderItem.total_price)}
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Action Buttons for Expandable View */}
                            {activeTab === 'active' && actions.length > 0 && (
                              <div className="mt-6 pt-6 border-t border-gray-200">
                                <div className="flex flex-col sm:flex-row gap-3">
                                  {actions.map((btn, idx) => (
                                    <motion.button
                                      key={idx}
                                      whileHover={{ scale: 1.02 }}
                                      whileTap={{ scale: 0.98 }}
                                      onClick={() => updateAssignmentStatus(item.id, btn.status)}
                                      className={clsx(
                                        "flex-1 py-3 rounded-xl font-medium text-sm transition-colors",
                                        idx === 0 
                                          ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm' 
                                          : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                                      )}
                                    >
                                      {btn.label}
                                    </motion.button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>

          {/* Performance Summary */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <Target className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">ON-TIME DELIVERY</p>
                    <p className="text-lg font-bold text-gray-900">{successRate}%</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
                    <Star className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">AVG. RATING</p>
                    <p className="text-lg font-bold text-gray-900">4.8/5</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">ORDER ACCURACY</p>
                    <p className="text-lg font-bold text-gray-900">99.2%</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// StatCard Component
interface StatCardProps {
  icon: React.ElementType;
  title: string;
  value: string;
  subtitle?: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  accentColor: 'emerald' | 'amber' | 'blue' | 'violet';
  delay: number;
}

function StatCard({ icon: Icon, title, value, subtitle, change, trend, accentColor, delay }: StatCardProps) {
  const accentStyles = {
    emerald: {
      icon: 'text-emerald-600',
      bg: 'bg-emerald-50',
      badge: 'text-emerald-700 bg-emerald-50 border border-emerald-100'
    },
    amber: {
      icon: 'text-amber-600',
      bg: 'bg-amber-50',
      badge: 'text-amber-700 bg-amber-50 border border-amber-100'
    },
    blue: {
      icon: 'text-blue-600',
      bg: 'bg-blue-50',
      badge: 'text-blue-700 bg-blue-50 border border-blue-100'
    },
    violet: {
      icon: 'text-violet-600',
      bg: 'bg-violet-50',
      badge: 'text-violet-700 bg-violet-50 border border-violet-100'
    }
  };

  const style = accentStyles[accentColor];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="space-y-1">
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <h3 className="text-xl font-semibold text-gray-900 mb-1">{value}</h3>
          {subtitle && (
            <p className="text-xs text-gray-500">{subtitle}</p>
          )}
        </div>
        <div className={`h-12 w-12 rounded-lg ${style.bg} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${style.icon}`} />
        </div>
      </div>
      
      {change && (
        <div className="flex items-center gap-2">
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${style.badge}`}>
            {trend === 'up' ? '↑ ' : trend === 'down' ? '↓ ' : ''}{change}
          </span>
        </div>
      )}
    </motion.div>
  );
}