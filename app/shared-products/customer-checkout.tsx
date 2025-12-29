//app/shared-products/customer-checkout.tsx

'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/src/lib/auth-context';
import AddressForm, { AddressData } from '../components/address-form';
import { supabase } from '@/src/lib/supabase-client';
import { FaEdit, FaCheckCircle } from 'react-icons/fa';

interface Product {
  id: string;
  product_name: string;
  price: number;
  stock_quantity: number;
}

interface OrderPlacerProps {
  product: Product;
  quantity: number;
  onSuccess?: (orderId: string) => void;
}

export default function CustomerCheckout({ product, quantity, onSuccess }: OrderPlacerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, user, isLoading: authLoading } = useAuth();
  
  const [step, setStep] = useState<'auth' | 'address' | 'payment' | 'success'>('auth');
  const [loading, setLoading] = useState(false);
  const [orderData, setOrderData] = useState<any>(null);
  const [userAddress, setUserAddress] = useState<AddressData | null>(null);
  const [hasSavedAddress, setHasSavedAddress] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'cod' | 'online'>('cod');

  const referralId = searchParams.get('ref');
  const totalAmount = product.price * quantity;

  useEffect(() => {
    if (isAuthenticated && user) {
      checkUserAddress();
      // If user is authenticated, go directly to address step
      setStep('address');
    } else if (!isAuthenticated && !authLoading) {
      setStep('auth');
    }
  }, [isAuthenticated, user, authLoading]);

  const checkUserAddress = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) return;

      const response = await fetch('/api/user/address', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();
      
      if (data.success && data.address) {
        setUserAddress(data.address);
        setHasSavedAddress(true);
        // If user has saved address, skip to payment
        setStep('payment');
      } else {
        // If no saved address, show address form
        setStep('address');
      }
    } catch (error) {
      console.error('Error fetching address:', error);
      setStep('address');
    }
  };

  // Handle login redirect
  const handleLoginRedirect = () => {
    const params = new URLSearchParams();
    params.append('redirect', encodeURIComponent(window.location.href));
    
    // Preserve all current parameters
    const currentParams = new URLSearchParams(window.location.search);
    currentParams.forEach((value, key) => {
      if (key !== 'redirect') { // Don't duplicate redirect
        params.append(key, value);
      }
    });
    
    router.push(`/auth/login?${params.toString()}`);
  };

  // Handle signup redirect
  const handleSignupRedirect = () => {
    const params = new URLSearchParams();
    params.append('redirect', encodeURIComponent(window.location.href));
    params.append('purchase_source', 'product');
    
    // Preserve all current parameters except redirect
    const currentParams = new URLSearchParams(window.location.search);
    currentParams.forEach((value, key) => {
      if (key !== 'redirect') { // Don't duplicate redirect
        params.append(key, value);
      }
    });
    
    router.push(`/auth/signup?${params.toString()}`);
  };

  const handleAddressSubmit = async (addressData: AddressData) => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (token) {
        // Save the address
        const response = await fetch('/api/user/address', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(addressData),
        });

        const data = await response.json();
        
        if (data.success) {
          setUserAddress(addressData);
          setHasSavedAddress(true);
          setShowAddressForm(false);
          setStep('payment');
        }
      }
    } catch (error) {
      console.error('Error saving address:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUseSavedAddress = () => {
    setStep('payment');
  };

  const handleEditAddress = () => {
    setShowAddressForm(true);
  };

  const handlePayment = async () => {
    if (!userAddress) {
      alert('Please add a shipping address');
      setStep('address');
      return;
    }
    
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) {
        router.push(`/auth/login?redirect=${encodeURIComponent(window.location.href)}`);
        return;
      }

      // Create order with payment information
      const response = await fetch('/api/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: product.id,
          quantity,
          address: userAddress,
          memberId: referralId || null,
          payment: {
            amount: totalAmount,
            method: selectedPaymentMethod, // 'cod' or 'online'
            status: selectedPaymentMethod === 'cod' ? 'pending' : 'paid',
            payment_date: selectedPaymentMethod === 'online' ? new Date().toISOString() : null,
          }
        }),
      });

      const data = await response.json();

      if (data.success) {
        setOrderData(data.order);
        setStep('success');
        onSuccess?.(data.order.id);
        
        setTimeout(() => {
          router.push('/dashboard/customer/orders');
        }, 3000);
      } else {
        console.error('Order creation error:', data);
        alert(data.error || 'Failed to create order');
      }
    } catch (error) {
      console.error('Order creation failed:', error);
      alert('Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600"></div>
        <p className="mt-4 text-gray-600">Loading checkout...</p>
      </div>
    );
  }

  // Auth Step - Show only when user is not authenticated
  if (step === 'auth') {
    return (
      <div className="max-w-md mx-auto">
        <div className="bg-white rounded-xl border border-gray-200 p-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Complete Your Purchase</h2>
            <p className="text-gray-600">Sign in or create an account to continue</p>
          </div>
          
          <div className="space-y-4">
            <button
              onClick={handleLoginRedirect}
              className="w-full bg-linear-to-r from-emerald-600 to-amber-600 text-white py-3.5 px-4 rounded-xl font-semibold hover:shadow-lg transition-all"
            >
              Sign In to Continue
            </button>
            
            <button
              onClick={handleSignupRedirect}
              className="w-full border-2 border-emerald-600 text-emerald-600 py-3.5 px-4 rounded-xl font-semibold hover:bg-emerald-50 transition-colors"
            >
              Create New Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Address Step - Show when user needs to add/select address
  if (step === 'address') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl border border-gray-200">
          {/* Header */}
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-2xl font-bold text-gray-900">Shipping Details</h2>
            <p className="text-gray-600 mt-1">Step 1 of 2</p>
          </div>
          
          {/* Order Summary */}
          <div className="p-6 border-b border-gray-100 bg-gray-50">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{product.product_name}</h3>
                <p className="text-sm text-gray-600">Quantity: {quantity}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-gray-900">₹{totalAmount.toLocaleString()}</p>
                <p className="text-sm text-gray-500">Total</p>
              </div>
            </div>
          </div>
          
          {/* Address Section */}
          <div className="p-6">
            {showAddressForm ? (
              <AddressForm
                initialData={userAddress || undefined}
                onSubmit={handleAddressSubmit}
                loading={loading}
              />
            ) : hasSavedAddress && userAddress ? (
              <div className="space-y-6">
                {/* Saved Address */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                        <FaCheckCircle className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">Saved Address</h3>
                        <p className="text-sm text-gray-600">We have your address on file</p>
                      </div>
                    </div>
                    <button
                      onClick={handleEditAddress}
                      className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-medium"
                    >
                      <FaEdit className="w-4 h-4" />
                      Edit
                    </button>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <p className="text-gray-700 mt-1">{userAddress.address_line1},{userAddress.address_line2}</p>
                    <p className="text-gray-700">
                      {userAddress.city}, {userAddress.state},{userAddress.country} - {userAddress.postal_code}
                    </p>
                  </div>
                </div>
                
                {/* Continue Button */}
                <button
                  onClick={handleUseSavedAddress}
                  className="w-full bg-linear-to-r from-emerald-600 to-amber-600 text-white py-4 px-6 rounded-xl font-semibold hover:shadow-xl transition-all"
                >
                  Continue to Payment
                </button>
              </div>
            ) : (
              <AddressForm
                onSubmit={handleAddressSubmit}
                loading={loading}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  // Payment Step - Show when address is set
  if (step === 'payment') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl border border-gray-200">
          {/* Header */}
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-2xl font-bold text-gray-900">Payment</h2>
            <p className="text-gray-600 mt-1">Step 2 of 2 - Complete your order</p>
          </div>
          
          {/* Order Summary */}
          <div className="p-6 border-b border-gray-100 bg-gray-50">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Product</span>
                <span className="font-medium text-gray-900">{product.product_name} × {quantity}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Price</span>
                <span className="font-medium text-gray-900">₹{product.price.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Quantity</span>
                <span className="font-medium text-gray-900">{quantity}</span>
              </div>
              <div className="pt-4 border-t border-gray-300">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold text-gray-900">Total Amount</span>
                  <span className="text-2xl font-bold text-emerald-600">₹{totalAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Shipping Address */}
          <div className="p-6 border-b border-gray-100">
            <h3 className="font-bold text-gray-900 mb-3">Shipping to:</h3>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-gray-700 mt-1">{userAddress?.address_line1},{userAddress?.address_line2}</p>
              <p className="text-gray-700">
                {userAddress?.city}, {userAddress?.state},{userAddress?.country} - {userAddress?.postal_code}
              </p>
              <button
                onClick={() => setStep('address')}
                className="mt-3 text-emerald-600 hover:text-emerald-700 font-medium text-sm"
              >
                Change address
              </button>
            </div>
          </div>
          
          {/* Payment Options */}
          <div className="p-6">
            <h3 className="font-bold text-gray-900 mb-4">Select Payment Method</h3>
            
            <div className="space-y-3 mb-8">
              {/* Cash on Delivery */}
              <label className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-xl hover:border-emerald-500 hover:bg-emerald-50 cursor-pointer transition-all has-checked:border-emerald-500 has-checked:bg-emerald-50">
                <input
                  type="radio"
                  name="payment"
                  value="cod"
                  checked={selectedPaymentMethod === 'cod'}
                  onChange={() => setSelectedPaymentMethod('cod')}
                  className="w-5 h-5 text-emerald-600"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">Cash on Delivery</div>
                  <div className="text-sm text-gray-600">Pay when you receive the order</div>
                </div>
                <div className="text-emerald-600 font-semibold">₹{totalAmount.toLocaleString()}</div>
              </label>
              
              {/* Online Payment */}
              <label className="flex items-center gap-4 p-4 border-2 border-gray-200 rounded-xl hover:border-emerald-500 hover:bg-emerald-50 cursor-pointer transition-all has-checked:border-emerald-500 has-checked:bg-emerald-50">
                <input
                  type="radio"
                  name="payment"
                  value="online"
                  checked={selectedPaymentMethod === 'online'}
                  onChange={() => setSelectedPaymentMethod('online')}
                  className="w-5 h-5 text-emerald-600"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">Online Payment</div>
                  <div className="text-sm text-gray-600">Pay securely with UPI, Card, or Net Banking</div>
                </div>
                <div className="text-emerald-600 font-semibold">₹{totalAmount.toLocaleString()}</div>
              </label>
            </div>
            
            {/* Place Order Button */}
            <button
              onClick={handlePayment}
              disabled={loading}
              className="w-full bg-linear-to-r from-emerald-600 to-amber-600 text-white py-4 px-6 rounded-xl font-bold text-lg hover:shadow-xl disabled:opacity-70 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Processing...
                </>
              ) : (
                <>
                  Place Order
                  <span className="text-lg">₹{totalAmount.toLocaleString()}</span>
                </>
              )}
            </button>
            
            <div className="mt-4 text-center text-sm text-gray-500">
              By placing your order, you agree to our Terms and Conditions
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Success Step
  if (step === 'success' && orderData) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl border border-green-200 p-8 text-center shadow-lg">
          {/* Success Icon */}
          <div className="w-24 h-24 bg-linear-to-br from-emerald-100 to-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
          
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Order Confirmed!</h2>
          <p className="text-gray-600 text-lg mb-8">
            Order #{orderData.order_number} placed successfully.
          </p>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => router.push('/orders')}
              className="flex-1 bg-linear-to-r from-emerald-600 to-amber-600 text-white py-4 px-6 rounded-xl font-semibold hover:shadow-xl transition-all"
            >
              View Orders
            </button>
            <button
              onClick={() => router.push('/')}
              className="flex-1 border-2 border-gray-300 text-gray-700 py-4 px-6 rounded-xl font-semibold hover:border-emerald-500 hover:bg-emerald-50 transition-colors"
            >
              Continue Shopping
            </button>
          </div>

          <p className="text-sm text-gray-500 mt-6">
            Redirecting to orders page...
          </p>
        </div>
      </div>
    );
  }

  return null;
}