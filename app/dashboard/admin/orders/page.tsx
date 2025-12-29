'use client';
import { Search, Filter, RefreshCw, ShoppingBag, Archive, Zap, User, Truck, DollarSign, ChevronDown, ChevronUp, Download, Eye, Package } from 'lucide-react';
import { useState, useEffect, useRef } from 'react'; 
import Link from 'next/link'; 

// NOTE: Assuming these common components are available and styled well
import { StatsCard } from '@/app/components/common/statsCard';
import { SearchInput } from '@/app/components/common/searchInput';
import { FilterSelect } from '@/app/components/common/filterSelect';
import { LoadingState } from '@/app/components/common/loadingState';
import { EmptyState } from '@/app/components/common/emptyState';
import { StatusBadge } from '@/app/components/common/statusBadge';
import { OrderDeliverySelect } from '../components/orderDeliverySelect';
import { OrderDetailsPanel } from '../components/orderDetailsPanel';
import { useOrders } from '@/src/hooks/useOrder';
import { STATS_CARDS_CONFIG, ORDER_STATUS_OPTIONS } from '@/src/lib/constants/orderConstants';

// Import table components (Assuming you have these defined for cleaner markup)
// import { Table, TableRow, TableCell } from '@/app/components/common/table'; 
// NOTE: Reverting to raw table structure as imports might be an issue.

// Table header configuration - defines column names
const TABLE_HEADERS = [
  { label: 'Order #', key: 'order-number' },
  { label: 'Customer', key: 'customer' },
  { label: 'Date', key: 'date' },
  { label: 'Amount', key: 'amount' },
  { label: 'Delivery Method', key: 'delivery' },
  { label: 'Status', key: 'status' },
  { label: 'Actions', key: 'actions' }
];

// Main component - Order Management Page (UNCHANGED LOGIC)
export default function AdminOrdersPage() {
  const {
    loading, error, searchTerm, setSearchTerm, statusFilter, setStatusFilter,
    expandedOrder, filteredOrders, stats, fetchOrders,
    handleStatusUpdate, handleDeliveryMethodUpdate, generateInvoice,
    trackShipping, toggleOrderExpand
  } = useOrders();

  if (loading) return <LoadingState message="Loading orders data..."  />;
  if (error) return <ErrorState error={error} onRetry={fetchOrders} />;

  return (
    <div className="space-y-8">
      <Header onRefresh={fetchOrders} />
      <StatsSection stats={stats} loading={loading} />
      
      {/* Search and filter controls - NOW USING SLEEKER DESIGN */}
      <FilterSection 
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
      />
      
      {/* Main orders table with premium card look */}
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100/70 overflow-hidden">
        <OrdersTable 
          orders={filteredOrders}
          expandedOrder={expandedOrder}
          onToggleExpand={toggleOrderExpand}
          onStatusUpdate={handleStatusUpdate}
          onDeliveryMethodUpdate={handleDeliveryMethodUpdate}
          onGenerateInvoice={generateInvoice}
          onTrackShipping={trackShipping}
        />
      </div>
    </div>
  );
}

// ------------------- REDESIGNED COMPONENTS -------------------

// Component: Page header with title and action buttons (UNCHANGED)
const Header = ({ onRefresh }: { onRefresh: () => void }) => (
  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight bg-linear-to-r from-slate-900 to-emerald-600 text-transparent bg-clip-text flex items-center gap-2">
        <ShoppingBag className="w-7 h-7 text-emerald-600" /> Order Management
      </h1>
      <p className="text-slate-500 mt-1 text-base font-medium">Review, process, and manage all customer transactions with precision.</p>
    </div>
    <div className="flex gap-3">
      <button onClick={onRefresh} 
        className="inline-flex items-center px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-all duration-300 shadow-xl shadow-emerald-500/40 text-sm font-semibold"
      >
        <RefreshCw className="w-4 h-4 me-2 animate-spin-slow" /> Refresh 
      </button>
    </div>
  </div>
);

// Component: Statistics cards showing order metrics (UNCHANGED)
const StatsSection = ({ stats, loading }: { stats: any; loading: boolean }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6">
    {STATS_CARDS_CONFIG.map((card) => {
      const Icon = card.icon;
      return (
        <StatsCard
          key={card.id}
          title={card.title}
          icon={card.icon}
          colors={card.colors}
          value={card.getValue(stats)}
          trend={card.getTrend?.()}
        />
      );
    })}
  </div>
);

// Component: Search and filter controls section - **SUPER ELEGANT CONTROL BAR**
const FilterSection = ({ searchTerm, setSearchTerm, statusFilter, setStatusFilter }: any) => (
  <div className="bg-white rounded-xl shadow-lg border border-slate-200/50 p-5 sticky top-16 z-20">
    <div className="flex flex-col md:flex-row gap-4 items-center">
      
      {/* Search Input - Taking up more space */}
      <div className="flex-1 w-full">
        <SearchInput
        
          value={searchTerm}
          onChange={setSearchTerm}
          // Using a more prominent input style from your redefined SearchInput
          placeholder="Search by Order #, Customer Name, or Email..."
          icon={Search}
          className="rounded-xl shadow-inner bg-slate-50/50 border-slate-200 focus:ring-amber-500/50 focus:border-amber-500/50"
        />
      </div>
      
      {/* Filter Select - Compact and on the right */}
      <div className="w-full md:w-64 shrink-0">
        <FilterSelect
          value={statusFilter}
          onChange={setStatusFilter}
          options={ORDER_STATUS_OPTIONS}
         
          icon={Filter}
          // Using a more prominent select style
          className=""
        />
      </div>
    </div>
  </div>
);

// Component: Main orders table with premium styling (ADJUSTED TO USE RAW MARKUP)
const OrdersTable = ({ orders, expandedOrder, onToggleExpand, ...actions }: any) => {
  if (orders.length === 0) {
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100/70">
          <thead className="bg-slate-50/70">
            <tr>
              {TABLE_HEADERS.map((header) => (
                <th
                  key={header.key}
                  className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider last:text-right"
                >
                  {header.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white">
            <tr>
              <td colSpan={7} className="py-20 text-center">
                <EmptyState
                  title="No orders found"
                  description="Adjust your search or status filter to see results."
                  icon={Archive}
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-100">
        <thead className="bg-slate-50/70">
          <tr>
            {TABLE_HEADERS.map((header) => (
              <th
                key={header.key}
                className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider last:text-right"
              >
                {header.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-100/70">
          {orders.map((order: any) => (
            <OrderRow
              key={order.id}
              order={order}
              isExpanded={expandedOrder === order.id}
              onToggle={() => onToggleExpand(order.id)}
              {...actions}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Component: Individual order row with enhanced hover and expansion (ADJUSTED FOR RAW MARKUP)
const OrderRow = ({ order, isExpanded, onToggle, ...actions }: any) => {
  return (
    <>
      <tr 
        onClick={onToggle}
        className={`
          transition-all duration-200 border-l-4 cursor-pointer
          ${isExpanded ? 'bg-slate-50 border-emerald-500 shadow-md' : 'hover:bg-slate-50/50 border-transparent'}
        `}
      >
        <OrderRowCells order={order} isExpanded={isExpanded} onToggle={onToggle} {...actions} />
      </tr>
      
      {isExpanded && (
        <tr className="bg-slate-50/30">
          <td colSpan={7} className="p-0">
            <div className="p-6 border-t border-slate-100/70 shadow-inner">
              <OrderDetailsPanel
                order={order}
                onGenerateInvoice={() => actions.onGenerateInvoice(order.id)}
                onTrackShipping={() => actions.onTrackShipping(order.id)}
                onStatusUpdate={(status) => actions.onStatusUpdate(order.id, status)}
              />
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

// Component: Table cells for order row (non-expanded view) - **FINAL REFINEMENTS**
const OrderRowCells = ({ order, isExpanded, onToggle, onDeliveryMethodUpdate, generateInvoice, trackShipping }: any) => (
  <>
    {/* Order Number (REDUCED FONT SIZE, BOLD) */}
    <td className="px-6 py-4 whitespace-nowrap" onClick={onToggle}>
      <div className="font-bold text-slate-900 text-sm transition-colors hover:text-emerald-600">
        #{order.order_number}
      </div>
      <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
        <Package className="w-3 h-3 text-amber-500" /> {order.total_items} items
      </div>
    </td>

    {/* Customer information with Gradient Avatar (UNCHANGED) */}
    <td className="px-6 py-4" onClick={onToggle}>
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 p-0.5 bg-linear-to-br from-emerald-500 to-amber-500 rounded-full flex items-center justify-center shadow-lg overflow-hidden shrink-0">
          <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-sm font-semibold text-slate-700">
              {order.user_info?.full_name ? order.user_info.full_name.charAt(0).toUpperCase() : <User className="w-4 h-4 text-slate-400" />}
          </div>
        </div>
        <div>
          <div className="font-medium text-slate-900 text-sm">{order.user_info?.full_name || '—'}</div>
          <div className="text-xs text-slate-500 truncate max-w-[180px]">{order.user_info?.email}</div>
        </div>
      </div>
    </td>

    {/* Order date (UNCHANGED) */}
    <td className="px-6 py-4 text-slate-600 text-sm whitespace-nowrap" onClick={onToggle}>
      <span className="font-medium">{new Date(order.created_at).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric'
      })}</span>
    </td>

    {/* Order amount (REDUCED FONT SIZE, BOLD) */}
    <td className="px-6 py-4" onClick={onToggle}>
      <div className="font-bold text-base text-emerald-800 flex items-center gap-1">
        <DollarSign className="w-4 h-4 text-amber-500" /> 
        {new Intl.NumberFormat('en-IN', {
          style: 'currency', currency: 'INR', minimumFractionDigits: 0
        }).format(order.total_amount)}
      </div>
    </td>

    {/* Delivery method selection (COMPACT AND STYLED) */}
    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
      {order.delivery_method ? (
        // COMPACT BADGE: Professional, minimal display
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 shadow-sm border border-emerald-200">
          <Truck className="w-3 h-3 me-1" />
          {order.delivery_method.charAt(0).toUpperCase() + order.delivery_method.slice(1)}
        </span>
      ) : (
        // ORDER DELIVERY SELECT: Styled for smaller font/size
        <div className="inline-block">
          <OrderDeliverySelect 
            value={order.delivery_method}
            orderId={order.id} 
            onChange={(method) => onDeliveryMethodUpdate(order.id, method)}
            // NOTE: Assuming OrderDeliverySelect internally uses small styling (e.g., text-sm, py-1)
          />
        </div>
      )}
    </td>

    {/* Order status badge (UNCHANGED) */}
    <td className="px-6 py-4" onClick={onToggle}>
      <StatusBadge status={order.status} compact />
    </td>
    
    {/* Actions column - INLINE BUTTONS (UNCHANGED) */}
    <td className="px-6 py-4 text-right">
      <div className="flex items-center gap-1 justify-end">
        
        {/* 1. View/Hide Details Toggle - Primary Action */}
        <button 
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          className="p-2 rounded-full text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors shadow-sm"
          title={isExpanded ? 'Hide Details' : 'View Details'}
        >
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
     
        
     
      </div>
    </td>
  </>
);

// Component: Error state display when data loading fails (UNCHANGED)
const ErrorState = ({ error, onRetry }: { error: string; onRetry: () => void }) => (
  <div className="min-h-screen bg-white flex items-center justify-center">
    <div className="text-center p-8 bg-slate-50 border border-amber-200 rounded-xl shadow-2xl shadow-amber-500/10">
      <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-amber-100 mb-4">
        <Zap className="h-8 w-8 text-amber-600" />
      </div>
      <p className="text-xl font-bold text-slate-900 mb-2">System Interruption</p>
      <p className="text-slate-600 max-w-md mx-auto mb-6 text-sm">
        We encountered an error loading your order data. This could be due to a server issue or an authorization lapse.
      </p>
      <code className="block p-3 bg-amber-50 text-amber-800 text-xs rounded-lg mb-6 max-w-sm mx-auto overflow-x-auto">{error}</code>
      <button 
        onClick={onRetry} 
        className="inline-flex items-center px-5 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-all duration-300 shadow-md shadow-emerald-500/30 text-sm font-semibold ring-1 ring-emerald-500"
      >
        <RefreshCw className="h-4 w-4 mr-2" /> Retry Connection
      </button>
    </div>
  </div>
);