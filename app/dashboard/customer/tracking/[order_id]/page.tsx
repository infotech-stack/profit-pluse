// app/customer/tracking/[order_id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  FiPackage, 
  FiMapPin, 
  FiClock, 
  FiUser, 
  FiPhone,
  FiNavigation,
  FiTruck,
  FiHome,
  FiCheckCircle,
  FiRefreshCw,
  FiShare2
} from 'react-icons/fi';

type TrackingStatus = {
  id: string;
  tracking_status: string;
  location_name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  updated_by_role: string;
  updated_by_identifier: string | null;
  created_at: string;
};

type OrderDetails = {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  created_at: string;
  estimated_delivery_time: string | null;
  driver_assignment: {
    driver_name: string;
    driver_phone: string;
    vehicle_type: string;
    vehicle_number: string;
    status: string;
    pickup_time: string | null;
    delivery_time: string | null;
  } | null;
  shipping_address: {
    address_line1: string;
    address_line2: string | null;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  } | null;
  driver_location: {
    latitude: number;
    longitude: number;
    created_at: string;
  } | null;
};

export default function CustomerTrackingPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.order_id as string;
  
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [trackingHistory, setTrackingHistory] = useState<TrackingStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTrackingData();
    
    // Set up polling for updates
    const interval = setInterval(() => {
      fetchTrackingData(false);
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [orderId]);

  const fetchTrackingData = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    if (!showLoading) setRefreshing(true);
    
    try {
      const response = await fetch(`/api/customer/orders/${orderId}/tracking`);
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setOrder(data.order);
          setTrackingHistory(data.tracking_history || []);
          setError(null);
        } else {
          setError(data.error || 'Failed to load tracking data');
        }
      } else {
        setError('Failed to load tracking data');
      }
    } catch (error) {
      console.error('Error fetching tracking data:', error);
      setError('Failed to load tracking data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'order_placed': 'bg-blue-100 text-blue-800',
      'confirmed': 'bg-indigo-100 text-indigo-800',
      'processing': 'bg-purple-100 text-purple-800',
      'assigned_to_driver': 'bg-yellow-100 text-yellow-800',
      'driver_accepted': 'bg-green-100 text-green-800',
      'picked_up': 'bg-orange-100 text-orange-800',
      'out_for_delivery': 'bg-red-100 text-red-800',
      'delivered': 'bg-emerald-100 text-emerald-800',
      'cancelled': 'bg-gray-100 text-gray-800',
      'delivery_failed': 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusText = (status: string) => {
    const texts: Record<string, string> = {
      'order_placed': 'Order Placed',
      'confirmed': 'Order Confirmed',
      'processing': 'Processing',
      'assigned_to_driver': 'Driver Assigned',
      'driver_accepted': 'Driver Accepted',
      'driver_rejected': 'Driver Rejected',
      'picked_up': 'Picked Up',
      'out_for_delivery': 'Out for Delivery',
      'delivered': 'Delivered',
      'cancelled': 'Cancelled',
      'delivery_failed': 'Delivery Failed',
      'reached_location': 'Driver at Location',
      'delivery_method_updated': 'Delivery Method Updated'
    };
    return texts[status] || status.replace('_', ' ').toUpperCase();
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const shareTracking = () => {
    if (navigator.share) {
      navigator.share({
        title: `Track Order ${order?.order_number}`,
        text: `Track your order ${order?.order_number} in real-time`,
        url: window.location.href
      });
    } else {
      // Fallback: Copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      alert('Tracking link copied to clipboard!');
    }
  };

  const openInMaps = (lat: number, lng: number) => {
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-lg text-gray-700 font-medium">Loading tracking information...</p>
          <p className="text-gray-500 mt-2">Fetching your order details</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <FiPackage className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Tracking Not Available</h2>
          <p className="text-gray-600 mb-4">{error || 'Order not found'}</p>
          <button
            onClick={() => router.push('/customer/orders')}
            className="px-6 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium"
          >
            View My Orders
          </button>
        </div>
      </div>
    );
  }

  const latestStatus = trackingHistory[0];
  const isDelivered = order.status === 'delivered';
  const hasDriver = order.driver_assignment !== null;
  const hasLiveLocation = order.driver_location !== null;

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
            <div className="flex items-center space-x-4">
              <div className="h-12 w-12 bg-linear-to-r from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                <FiPackage className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Track Order</h1>
                <p className="text-gray-600">#{order.order_number}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={shareTracking}
                className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                <FiShare2 className="h-4 w-4" />
                <span>Share</span>
              </button>
              <button
                onClick={() => fetchTrackingData(false)}
                disabled={refreshing}
                className="flex items-center space-x-2 px-4 py-2.5 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-medium disabled:opacity-50"
              >
                <FiRefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Order Summary Card */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">Order Value</h3>
              <p className="text-2xl font-bold text-gray-900">₹{order.total_amount}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">Order Date</h3>
              <p className="text-lg text-gray-900">{formatDate(order.created_at)}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">Current Status</h3>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(latestStatus?.tracking_status || order.status)}`}>
                {getStatusText(latestStatus?.tracking_status || order.status)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Tracking Timeline */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Tracking History</h2>
              
              <div className="space-y-6">
                {trackingHistory.length === 0 ? (
                  <div className="text-center py-8">
                    <FiClock className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600">No tracking information available yet</p>
                  </div>
                ) : (
                  trackingHistory.map((status, index) => (
                    <div key={status.id} className="flex items-start space-x-4">
                      <div className="flex flex-col items-center">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                          index === 0 
                            ? 'bg-emerald-100 text-emerald-600 border-2 border-emerald-500' 
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {index === 0 ? '📍' : '•'}
                        </div>
                        {index < trackingHistory.length - 1 && (
                          <div className="h-16 w-0.5 bg-gray-300 mt-2"></div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold text-gray-900">
                            {getStatusText(status.tracking_status)}
                          </h3>
                          <span className="text-sm text-gray-500">
                            {formatTime(status.created_at)}
                          </span>
                        </div>
                        {status.notes && (
                          <p className="text-gray-600 mb-2">{status.notes}</p>
                        )}
                        {status.latitude && status.longitude && (
                          <button
                            onClick={() => openInMaps(status.latitude!, status.longitude!)}
                            className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 text-sm"
                          >
                            <FiMapPin className="h-3 w-3" />
                            <span>View Location</span>
                          </button>
                        )}
                        <p className="text-xs text-gray-500 mt-2">
                          Updated by: {status.updated_by_role}
                          {status.updated_by_identifier && ` (${status.updated_by_identifier})`}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Delivery Info */}
          <div className="space-y-8">
            {/* Driver Info Card */}
            {hasDriver && (
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Driver Information</h2>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="h-12 w-12 bg-linear-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                      <FiUser className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{order.driver_assignment!.driver_name}</p>
                      <p className="text-sm text-gray-600">{order.driver_assignment!.vehicle_type} • {order.driver_assignment!.vehicle_number}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2 text-gray-700">
                      <FiPhone className="h-4 w-4" />
                      <span className="text-sm">{order.driver_assignment!.driver_phone}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-gray-700">
                      <FiTruck className="h-4 w-4" />
                      <span className="text-sm capitalize">{order.driver_assignment!.status.replace('_', ' ')}</span>
                    </div>
                    {order.driver_assignment!.pickup_time && (
                      <div className="flex items-center space-x-2 text-gray-700">
                        <FiClock className="h-4 w-4" />
                        <span className="text-sm">Picked up at {formatTime(order.driver_assignment!.pickup_time)}</span>
                      </div>
                    )}
                  </div>
                  
                  {hasLiveLocation && !isDelivered && (
                    <button
                      onClick={() => openInMaps(
                        order.driver_location!.latitude,
                        order.driver_location!.longitude
                      )}
                      className="w-full mt-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium flex items-center justify-center space-x-2"
                    >
                      <FiNavigation className="h-4 w-4" />
                      <span>View Driver Live Location</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Delivery Address Card */}
            {order.shipping_address && (
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Delivery Address</h2>
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center">
                      <FiHome className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {order.shipping_address.address_line1}
                      </p>
                      {order.shipping_address.address_line2 && (
                        <p className="text-gray-700">{order.shipping_address.address_line2}</p>
                      )}
                      <p className="text-gray-700">
                        {order.shipping_address.city}, {order.shipping_address.state} - {order.shipping_address.postal_code}
                      </p>
                      <p className="text-gray-600 text-sm">{order.shipping_address.country}</p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => window.open(`https://maps.google.com/?q=${order.shipping_address!.address_line1}+${order.shipping_address!.city}`, '_blank')}
                    className="w-full py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:border-gray-400 transition-colors font-medium flex items-center justify-center space-x-2"
                  >
                    <FiNavigation className="h-4 w-4" />
                    <span>Open in Maps</span>
                  </button>
                </div>
              </div>
            )}

            {/* Estimated Delivery Card */}
            {order.estimated_delivery_time && !isDelivered && (
              <div className="bg-linear-to-br from-blue-500 to-blue-600 rounded-2xl shadow-xl p-6 text-white">
                <h3 className="text-lg font-bold mb-2">Estimated Delivery</h3>
                <div className="flex items-center space-x-3">
                  <FiClock className="h-6 w-6 opacity-80" />
                  <div>
                    <p className="text-xl font-bold">
                      {formatTime(order.estimated_delivery_time)}
                    </p>
                    <p className="text-sm opacity-90">
                      {formatDate(order.estimated_delivery_time)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Delivery Completed Card */}
            {isDelivered && order.driver_assignment?.delivery_time && (
              <div className="bg-linear-to-br from-emerald-500 to-emerald-600 rounded-2xl shadow-xl p-6 text-white">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold">Delivery Completed</h3>
                  <FiCheckCircle className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm opacity-90">Delivered at:</p>
                  <p className="text-xl font-bold">
                    {formatTime(order.driver_assignment.delivery_time)}
                  </p>
                  <p className="text-sm opacity-90">
                    {formatDate(order.driver_assignment.delivery_time)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="text-center">
            <p className="text-gray-600 text-sm">
              Order #{order.order_number} • Last updated: {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </p>
            <p className="text-gray-500 text-xs mt-2">
              Tracking updates automatically every 30 seconds
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}