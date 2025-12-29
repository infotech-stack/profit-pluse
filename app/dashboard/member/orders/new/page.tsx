// app/dashboard/member/orders/new/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FiArrowLeft, FiShoppingCart, FiUser, FiPhone, FiMapPin, FiCreditCard, FiCheck, FiPackage, FiTrendingUp, FiAward } from 'react-icons/fi';
import { FaRupeeSign, FaTruck, FaGem, FaCrown } from 'react-icons/fa';

interface OrderData {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  commission: number;
  businessValue: number;
}

interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
}

export default function NewOrderPage() {
  const router = useRouter();
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    landmark: ''
  });

  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online'>('cod');

  useEffect(() => {
    const storedOrder = sessionStorage.getItem('currentOrder');
    if (storedOrder) {
      setOrderData(JSON.parse(storedOrder));
    } else {
      router.push('/dashboard/member/products');
    }
    setLoading(false);
  }, [router]);

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setShippingAddress(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateForm = () => {
    const requiredFields: (keyof ShippingAddress)[] = ['fullName', 'phone', 'addressLine1', 'city', 'state', 'pincode'];
    for (const field of requiredFields) {
      const value = shippingAddress[field];
      if (!value || !value.trim()) {
        return false;
      }
    }
    return true;
  };

  const handlePlaceOrder = async () => {
    if (!orderData || !validateForm()) return;

    setPlacingOrder(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const orderPayload = {
        productId: orderData.productId,
        quantity: orderData.quantity,
        totalAmount: orderData.price * orderData.quantity,
        shippingAddress,
        paymentMethod,
        commission: orderData.commission * orderData.quantity,
        businessValue: orderData.businessValue * orderData.quantity
      };


      sessionStorage.removeItem('currentOrder');
      setOrderPlaced(true);
      
      setTimeout(() => {
        router.push('/dashboard/member/orders');
      }, 3000);
      
    } catch (error) {
      console.error('Error placing order:', error);
      alert('Failed to place order. Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const totalAmount = orderData ? orderData.price * orderData.quantity : 0;
  const shippingCharge = totalAmount > 499 ? 0 : 50;
  const finalAmount = totalAmount + shippingCharge;

  if (loading) {
    return (
      <div className="min-h-screen py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-7 bg-gray-200 rounded-full w-64 mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="h-72 bg-gray-100 rounded-2xl"></div>
                <div className="h-52 bg-gray-100 rounded-2xl"></div>
              </div>
              <div className="space-y-4">
                <div className="h-80 bg-gray-100 rounded-2xl"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="min-h-screen bg-gray-50 py-6">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-16">
            <div className="relative inline-block mb-6">
              <div className="w-28 h-28 bg-amber-500 rounded-full flex items-center justify-center mx-auto shadow-xl">
                <FiShoppingCart className="w-14 h-14 text-white" />
              </div>
              <div className="absolute -top-2 -right-2 w-7 h-7 bg-amber-600 rounded-full flex items-center justify-center shadow-lg">
                <FiPackage className="w-3 h-3 text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Order Journey Awaits
            </h2>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Begin your shopping experience by selecting a wonderful product first.
            </p>
            <button
              onClick={() => router.push('/dashboard/member/products')}
              className="group inline-flex items-center gap-3 px-6 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 transition-all duration-300 transform hover:-translate-y-1 shadow-lg hover:shadow-xl"
            >
              <FiArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Explore Products
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-gray-50 py-6">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-16">
            <div className="relative inline-block mb-6">
              <div className="w-36 h-36 bg-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-xl">
                <FiCheck className="w-16 h-16 text-white" />
              </div>
              <div className="absolute -top-3 -right-3 w-10 h-10 bg-amber-500 rounded-full flex items-center justify-center shadow-lg animate-bounce">
                <FaCrown className="w-5 h-5 text-white" />
              </div>
              <div className="absolute -bottom-2 -left-3 w-8 h-8 bg-emerald-400 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                <FaGem className="w-4 h-4 text-white" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Order Confirmed! 🎉
            </h2>
            <p className="text-gray-600 mb-6 font-light">
              Your journey to amazing benefits begins now
            </p>
            <div className="bg-white rounded-2xl p-6 shadow-lg max-w-md mx-auto border border-gray-200">
              <div className="flex justify-between items-center mb-3">
                <span className="text-gray-700 font-semibold">Order Total</span>
                <span className="text-xl font-bold text-emerald-600">
                  <FaRupeeSign className="inline w-4 h-4 mr-1" />
                  {finalAmount.toLocaleString()}
                </span>
              </div>
              <div className="text-left space-y-1">
                <p className="text-sm text-gray-500">
                  {orderData.quantity} × {orderData.productName}
                </p>
                <p className="text-sm text-amber-600 font-medium">
                  + {orderData.commission * orderData.quantity} Commission Earned
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4">
          <button
            onClick={() => router.back()}
            className="group inline-flex items-center gap-3 px-5 py-3 bg-white rounded-xl border border-gray-200 hover:border-amber-300 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-center w-9 h-9 bg-amber-500 rounded-lg group-hover:bg-amber-600 transition-all duration-300 shadow-inner">
              <FiArrowLeft className="w-4 h-4 text-white" />
            </div>
            <div className="text-left">
              <p className="font-semibold text-gray-900 group-hover:text-amber-700 transition-colors text-sm">
                Back to Product
              </p>
              <p className="text-xs text-gray-500">Continue shopping</p>
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column */}
          <div className="flex flex-col gap-6">
            {/* Order Summary */}
            <div className="flex-1 bg-white rounded-2xl p-6 shadow-xl border border-gray-200">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center shadow-lg">
                  <FiShoppingCart className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Order Summary
                  </h3>
                  <p className="text-amber-600 text-xs">Review your selection</p>
                </div>
              </div>
              
              <div className="flex-1 space-y-4">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-200">
                  <div>
                    <p className="font-bold text-gray-900">{orderData.productName}</p>
                    <p className="text-amber-600 text-xs font-medium">Quantity: {orderData.quantity}</p>
                  </div>
                  <p className="text-lg font-bold text-gray-900">
                    <FaRupeeSign className="inline w-3 h-3 mr-1" />
                    {(orderData.price * orderData.quantity).toLocaleString()}
                  </p>
                </div>
                
                <div className="border-t border-gray-200 pt-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 text-sm">Subtotal</span>
                    <span className="font-semibold text-gray-900 text-sm">
                      <FaRupeeSign className="inline w-2 h-2 mr-1" />
                      {(orderData.price * orderData.quantity).toLocaleString()}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 text-sm">Shipping</span>
                    <span className={shippingCharge === 0 ? 'text-emerald-600 font-bold text-sm' : 'text-gray-900 font-semibold text-sm'}>
                      {shippingCharge === 0 ? (
                        <span className="flex items-center gap-1">
                          <FaTruck className="w-3 h-3" />
                          FREE
                        </span>
                      ) : (
                        <>
                          <FaRupeeSign className="inline w-2 h-2 mr-1" />
                          {shippingCharge.toLocaleString()}
                        </>
                      )}
                    </span>
                  </div>
                  
                  {shippingCharge === 0 && (
                    <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                      <p className="text-emerald-700 text-xs font-medium text-center">
                        🎉 You've unlocked free shipping!
                      </p>
                    </div>
                  )}
                  
                  <div className="flex justify-between items-center pt-3 border-t border-gray-300">
                    <span className="text-lg font-bold text-gray-900">Total Amount</span>
                    <span className="text-xl font-bold text-gray-900">
                      <FaRupeeSign className="inline w-4 h-4 mr-1" />
                      {finalAmount.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="flex-1 bg-white rounded-2xl p-6 shadow-xl border border-gray-200">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                  <FiMapPin className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Delivery Address
                  </h3>
                  <p className="text-emerald-600 text-xs">Where should we deliver?</p>
                </div>
              </div>
              
              <div className="flex-1 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="flex items-center gap-1 text-xs font-semibold text-gray-700">
                      <FiUser className="w-3 h-3 text-amber-500" />
                      Full Name *
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={shippingAddress.fullName}
                      onChange={handleAddressChange}
                      className="w-full px-3 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300 placeholder-gray-400 text-sm"
                      placeholder="Enter your full name"
                      required
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <label className="flex items-center gap-1 text-xs font-semibold text-gray-700">
                      <FiPhone className="w-3 h-3 text-amber-500" />
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={shippingAddress.phone}
                      onChange={handleAddressChange}
                      className="w-full px-3 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300 placeholder-gray-400 text-sm"
                      placeholder="Your contact number"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="flex items-center gap-1 text-xs font-semibold text-gray-700">
                    <FiMapPin className="w-3 h-3 text-amber-500" />
                    Street Address *
                  </label>
                  <input
                    type="text"
                    name="addressLine1"
                    value={shippingAddress.addressLine1}
                    onChange={handleAddressChange}
                    className="w-full px-3 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300 placeholder-gray-400 text-sm"
                    placeholder="House number, street name"
                    required
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">
                    Address Line 2
                  </label>
                  <input
                    type="text"
                    name="addressLine2"
                    value={shippingAddress.addressLine2}
                    onChange={handleAddressChange}
                    className="w-full px-3 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300 placeholder-gray-400 text-sm"
                    placeholder="Apartment, suite, building (optional)"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700">City *</label>
                    <input
                      type="text"
                      name="city"
                      value={shippingAddress.city}
                      onChange={handleAddressChange}
                      className="w-full px-3 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300 placeholder-gray-400 text-sm"
                      placeholder="Your city"
                      required
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700">State *</label>
                    <input
                      type="text"
                      name="state"
                      value={shippingAddress.state}
                      onChange={handleAddressChange}
                      className="w-full px-3 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300 placeholder-gray-400 text-sm"
                      placeholder="Your state"
                      required
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700">PIN Code *</label>
                    <input
                      type="text"
                      name="pincode"
                      value={shippingAddress.pincode}
                      onChange={handleAddressChange}
                      className="w-full px-3 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300 placeholder-gray-400 text-sm"
                      placeholder="6-digit PIN"
                      required
                    />
                  </div>
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Landmark</label>
                  <input
                    type="text"
                    name="landmark"
                    value={shippingAddress.landmark}
                    onChange={handleAddressChange}
                    className="w-full px-3 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300 placeholder-gray-400 text-sm"
                    placeholder="Nearby famous place (optional)"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-6">
            {/* Payment Method */}
            <div className="flex-1 bg-white rounded-2xl p-6 shadow-xl border border-gray-200">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center shadow-lg">
                  <FiCreditCard className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Payment Method
                  </h3>
                  <p className="text-amber-600 text-xs">Choose how to pay</p>
                </div>
              </div>
              
              <div className="space-y-3">
                <label className="block group cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cod')}
                    className="hidden"
                  />
                  <div className={`p-4 rounded-xl border-2 transition-all duration-300 ${
                    paymentMethod === 'cod' 
                      ? 'border-amber-500 bg-amber-50 shadow-lg' 
                      : 'border-gray-200 bg-white hover:border-amber-300 hover:shadow-md'
                  }`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        paymentMethod === 'cod' ? 'border-amber-500 bg-amber-500' : 'border-gray-300'
                      }`}>
                        {paymentMethod === 'cod' && <div className="w-1.5 h-1.5 bg-white rounded-full"></div>}
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-gray-900 text-sm">Cash on Delivery</p>
                        <p className="text-xs text-gray-500 mt-0.5">Pay when your order arrives</p>
                      </div>
                      <div className="w-10 h-7 bg-amber-500 rounded flex items-center justify-center">
                        <span className="text-white text-xs font-bold">COD</span>
                      </div>
                    </div>
                  </div>
                </label>
                
                <label className="block group cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="online"
                    checked={paymentMethod === 'online'}
                    onChange={(e) => setPaymentMethod(e.target.value as 'online')}
                    className="hidden"
                  />
                  <div className={`p-4 rounded-xl border-2 transition-all duration-300 ${
                    paymentMethod === 'online' 
                      ? 'border-emerald-500 bg-emerald-50 shadow-lg' 
                      : 'border-gray-200 bg-white hover:border-emerald-300 hover:shadow-md'
                  }`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        paymentMethod === 'online' ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'
                      }`}>
                        {paymentMethod === 'online' && <div className="w-1.5 h-1.5 bg-white rounded-full"></div>}
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-gray-900 text-sm">Online Payment</p>
                        <p className="text-xs text-gray-500 mt-0.5">UPI, Cards, Net Banking</p>
                      </div>
                      <div className="w-10 h-7 bg-emerald-500 rounded flex items-center justify-center">
                        <span className="text-white text-xs font-bold">UPI</span>
                      </div>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Your Rewards */}
            <div className="flex-1 bg-white rounded-2xl p-6 shadow-xl border border-gray-200">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                  <FiTrendingUp className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Your Rewards
                  </h3>
                  <p className="text-emerald-600 text-xs">Amazing benefits await</p>
                </div>
              </div>
              
              <div className="flex-1 space-y-4">
                <div className="p-4 bg-amber-500 rounded-xl text-white shadow-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                        <FiTrendingUp className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-amber-100 font-medium text-xs">Total Commission</p>
                        <p className="text-xl font-bold mt-0.5">
                          <FaRupeeSign className="inline w-4 h-4 mr-1" />
                          {(orderData.commission * orderData.quantity).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="p-4 bg-emerald-500 rounded-xl text-white shadow-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                        <FiAward className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-emerald-100 font-medium text-xs">Business Value</p>
                        <p className="text-xl font-bold mt-0.5">
                          {(orderData.businessValue * orderData.quantity).toLocaleString()} PV
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Place Order Button */}
            <div className="mt-auto">
              <button
                onClick={handlePlaceOrder}
                disabled={placingOrder || !validateForm()}
                className="w-full group relative overflow-hidden bg-amber-500 text-white rounded-xl p-5 font-bold text-lg hover:bg-amber-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-500 transform hover:-translate-y-1 shadow-xl hover:shadow-2xl"
              >
                <div className="relative z-10 flex items-center justify-center gap-3">
                  {placingOrder ? (
                    <>
                      <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-base">Creating Your Order...</span>
                    </>
                  ) : (
                    <>
                      <FiCheck className="w-6 h-6 group-hover:scale-110 transition-transform" />
                      <span className="text-base">Confirm & Place Order</span>
                    </>
                  )}
                </div>
                
                <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-linear-to-r from-transparent via-white/20 to-transparent"></div>
              </button>

              {!validateForm() && (
                <div className="mt-3 p-3 bg-amber-50 rounded-xl border border-amber-200 text-center">
                  <p className="text-amber-700 font-medium text-sm flex items-center justify-center gap-1">
                    <FiMapPin className="w-3 h-3" />
                    Complete shipping details to continue
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}