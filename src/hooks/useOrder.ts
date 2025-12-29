// src/hooks/useOrders.ts
import { useState, useCallback, useMemo, useEffect } from 'react';
import { apiClient } from '@/src/lib/api-client';
import { Order } from '../types/order';


// Import external types if they exist, otherwise define them here
// Remove the local interfaces if you have them in external files

interface UseOrdersReturn {
  // State
  orders: Order[];
  loading: boolean;
  error: string | null;
  searchTerm: string;
  statusFilter: string;
  expandedOrder: string | null;
  actionMenu: string | null;
  filteredOrders: Order[];
  stats: {
    totalOrders: number;
    totalRevenue: number;
    pendingOrders: number;
    uniqueCustomers: number;
  };
  
  // Setters
  setSearchTerm: (term: string) => void;
  setStatusFilter: (filter: string) => void;
  
  // Actions
  fetchOrders: () => Promise<void>;
  handleStatusUpdate: (orderId: string, newStatus: Order['status']) => Promise<void>;
  handleDeliveryMethodUpdate: (orderId: string, method: string) => Promise<void>;
  generateInvoice: (orderId: string) => void;
  trackShipping: (orderId: string) => void;
  toggleOrderExpand: (orderId: string) => void;
  toggleActionMenu: (orderId: string) => void;
}

export function useOrders(): UseOrdersReturn {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [actionMenu, setActionMenu] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Using the API client for consistency
      const data = await apiClient.get<{ success: boolean; count: number; orders: Order[] }>(
        '/api/admin/orders'
      );
      
      if (data.success) {
        setOrders(data.orders || []);
      } else {
        setError('Failed to fetch orders');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred while fetching orders';
      setError(errorMessage);
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = 
        order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.user_info?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.user_info?.email?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  const handleStatusUpdate = useCallback(async (orderId: string, newStatus: Order['status']) => {
    try {
      await apiClient.put(
        `/api/admin/orders/${orderId}/status`,
        { status: newStatus }
      );

      // Update local state optimistically
      setOrders(prev => prev.map(order => 
        order.id === orderId ? { ...order, status: newStatus } : order
      ));
      
      // Refresh orders to ensure consistency
      await fetchOrders();
    } catch (error) {
      console.error('Error updating status:', error);
      // Revert on error by refetching
      await fetchOrders();
      throw error; // Re-throw for error handling in components
    }
  }, [fetchOrders]);

  const handleDeliveryMethodUpdate = useCallback(async (orderId: string, method: string) => {
    // Optimistic update
    setOrders(prev => prev.map(o => 
      o.id === orderId ? { ...o, delivery_method: method as any } : o
    ));

    try {
      await apiClient.put(
        `/api/admin/orders/${orderId}/delivery-method`,
        { delivery_method: method }
      );
    } catch (error) {
      console.error('Error updating delivery method:', error);
      // Revert on error
      await fetchOrders();
      throw error;
    }
  }, [fetchOrders]);

  const generateInvoice = useCallback(async (orderId: string) => {
    try {
      // If you have an API endpoint for invoice generation
      const response = await apiClient.post<{ url: string; success: boolean }>(
        `/api/admin/orders/${orderId}/invoice`
      );
      
      if (response.success && response.url) {
        // Open the invoice in a new tab or download it
        window.open(response.url, '_blank');
      } else {
        console.log('Generating invoice for:', orderId);
        // Fallback to console log if no API endpoint
        // Add your invoice generation logic here
      }
    } catch (error) {
      console.error('Error generating invoice:', error);
      // Fallback
      console.log('Generating invoice for:', orderId);
    }
  }, []);

  const trackShipping = useCallback(async (orderId: string) => {
    try {
      // If you have a tracking API endpoint
      const response = await apiClient.get<{ trackingUrl: string; success: boolean }>(
        `/api/admin/orders/${orderId}/tracking`
      );
      
      if (response.success && response.trackingUrl) {
        window.open(response.trackingUrl, '_blank');
      } else {
        console.log('Tracking shipping for:', orderId);
        // Fallback to console log
      }
    } catch (error) {
      console.error('Error tracking shipping:', error);
      // Fallback
      console.log('Tracking shipping for:', orderId);
    }
  }, []);

  const toggleOrderExpand = useCallback((orderId: string) => {
    setExpandedOrder(prev => prev === orderId ? null : orderId);
  }, []);

  const toggleActionMenu = useCallback((orderId: string) => {
    setActionMenu(prev => prev === orderId ? null : orderId);
  }, []);

  // Calculate stats
  const stats = useMemo(() => {
    const totalRevenue = orders.reduce((sum, order) => sum + order.total_amount, 0);
    const pendingOrders = orders.filter(o => o.status === 'confirmed').length;
    const uniqueCustomers = new Set(orders.map(o => o.user_info?.email)).size;
    
    return {
      totalOrders: orders.length,
      totalRevenue,
      pendingOrders,
      uniqueCustomers,
    };
  }, [orders]);

  // Polling effect for real-time updates (optional)
  useEffect(() => {
    fetchOrders();
    
    // Optional: Set up polling for real-time updates
    const pollInterval = setInterval(() => {
      // You might want to add a condition to only poll when needed
      // e.g., when there are pending orders
      if (orders.some(order => order.status === 'pending' || order.status === 'shipped')) {
        fetchOrders();
      }
    }, 30000); // Poll every 30 seconds
    
    return () => clearInterval(pollInterval);
  }, [fetchOrders]);

  // Optional: Subscribe to real-time updates via Supabase
  useEffect(() => {
    // You can add Supabase real-time subscription here if needed
    // This would replace the polling mechanism above
  }, []);

  return {
    // State
    orders,
    loading,
    error,
    searchTerm,
    statusFilter,
    expandedOrder,
    actionMenu,
    filteredOrders,
    stats,
    
    // Setters
    setSearchTerm,
    setStatusFilter,
    
    // Actions
    fetchOrders,
    handleStatusUpdate,
    handleDeliveryMethodUpdate,
    generateInvoice,
    trackShipping,
    toggleOrderExpand,
    toggleActionMenu,
  };
}