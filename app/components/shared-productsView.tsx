// app/shared-products/product-view.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import { FaRulerCombined, FaRupeeSign, FaShoppingCart, FaTruck, FaWeight } from 'react-icons/fa';
import { FiArrowLeft, FiPackage, FiTag, FiX } from 'react-icons/fi';
import { IoIosArrowForward } from 'react-icons/io';
import Image from 'next/image';
import OrderPlacer from '../shared-products/customer-checkout';
import { useRouter } from 'next/navigation';

interface Product {
  weight_kg: React.ReactNode;
  length_cm: React.ReactNode;
  width_cm: React.ReactNode;
  height_cm: React.ReactNode;
  sku: React.ReactNode;
  tags: string[];
  id: string;
  product_name: string;
  description: string;
  price: number;
  compare_price?: number;
  stock_quantity: number;
  product_images: {
    id: string;
    image_url: string;
    is_primary: boolean;
  }[];
  category?: string;
}

interface ProductViewProps {
  productId: string;
  mode?: 'page' | 'modal';
  onClose?: () => void;
  referralId?: string | null;
}

export default function ProductView({ 
  productId, 
  mode = 'page',
  onClose,
  referralId 
}: ProductViewProps) {
  const router = useRouter();
  const modalRef = useRef<HTMLDivElement>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showOrderPlacer, setShowOrderPlacer] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    fetchProduct();
  }, [productId]);

  useEffect(() => {
    if (mode === 'modal') {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = 'unset';
      };
    }
  }, [mode]);

  const fetchProduct = async () => {
    try {
      const response = await fetch(`/api/user/products/${productId}`);
      const data = await response.json();
      
      if (data.success) {
        setProduct(data.product);
      }
    } catch (error) {
      console.error('Error fetching product:', error);
    } finally {
      setLoading(false);
    }
  };

// In ProductView component, update the handleBuyNow function
const handleBuyNow = () => {
  // Set the URL parameters
  const params = new URLSearchParams();
  if (referralId) params.append('ref', referralId);
  params.append('purchase_source', mode === 'modal' ? 'modal' : 'product');
  
  const newUrl = `${window.location.pathname}?${params.toString()}`;
  window.history.pushState({}, '', newUrl);
  
  // Always show the OrderPlacer
  setShowOrderPlacer(true);
};

  const handleIncrement = () => {
    if (product && quantity < Math.min(product.stock_quantity, 10)) {
      setQuantity(prev => prev + 1);
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity(prev => prev - 1);
    }
  };

  const handleOrderSuccess = () => {
    setShowOrderPlacer(false);
    if (mode === 'modal' && onClose) {
      handleModalClose();
    }
  };

  const handleModalClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      if (onClose) onClose();
    }, 200);
  };

const handleBackdropClick = (e: React.MouseEvent) => {
  if (showOrderPlacer) return; // Don't close if OrderPlacer is shown
  
  if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
    handleModalClose();
  }
};

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && mode === 'modal' && onClose) {
      handleModalClose();
    }
  };

  useEffect(() => {
    if (mode === 'modal') {
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [mode, onClose]);

  const calculateDiscount = () => {
    if (!product?.compare_price) return 0;
    return Math.round(((product.compare_price - product.price) / product.compare_price) * 100);
  };

  // Loading state
  if (loading) {
    if (mode === 'modal') {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70">
          <div className="flex flex-col items-center gap-4 p-6 bg-white rounded-xl shadow-xl">
            <div className="relative w-12 h-12">
              <div className="absolute inset-0 bg-linear-to-r from-emerald-500 to-amber-500 rounded-xl animate-pulse"></div>
              <div className="absolute inset-1 bg-white rounded-lg flex items-center justify-center">
                <Image 
                  src="/favicon.ico" 
                  alt="Profit Pulse" 
                  width={20}
                  height={20}
                  className="rounded"
                />
              </div>
            </div>
            <div className="h-2 w-32 bg-linear-to-r from-emerald-100 to-amber-100 rounded-full animate-pulse"></div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-gray-50 to-white">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 bg-linear-to-r from-emerald-500 to-amber-500 rounded-xl animate-pulse"></div>
            <div className="absolute inset-1 bg-white rounded-lg flex items-center justify-center">
              <Image 
                src="/favicon.ico" 
                alt="Profit Pulse" 
                width={20}
                height={20}
                className="rounded"
              />
            </div>
          </div>
          <div className="h-2 w-32 bg-linear-to-r from-emerald-100 to-amber-100 rounded-full animate-pulse"></div>
        </div>
      </div>
    );
  }

  // Error state
  if (!product) {
    if (mode === 'modal') {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md mx-4">
            <div className="text-center space-y-4">
              <div className="relative w-16 h-16 mx-auto">
                <div className="absolute inset-0 bg-linear-to-r from-emerald-500 to-amber-500 rounded-xl"></div>
                <div className="absolute inset-1 bg-white rounded-lg flex items-center justify-center">
                  <Image 
                    src="/favicon.ico" 
                    alt="Profit Pulse" 
                    width={32}
                    height={32}
                    className="rounded"
                  />
                </div>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Product Not Found</h2>
                <p className="text-gray-600 mb-4 text-sm">This product is no longer available.</p>
                <button
                  onClick={handleModalClose}
                  className="inline-flex items-center gap-2 bg-linear-to-r from-emerald-500 to-emerald-600 text-white px-5 py-2.5 rounded-lg font-medium hover:shadow-md transition-all duration-200 text-sm"
                >
                  <FiArrowLeft size={14} />
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-gray-50 to-white px-4">
        <div className="text-center space-y-4 max-w-md">
          <div className="relative w-16 h-16 mx-auto">
            <div className="absolute inset-0 bg-linear-to-r from-emerald-500 to-amber-500 rounded-xl"></div>
            <div className="absolute inset-1 bg-white rounded-lg flex items-center justify-center">
              <Image 
                src="/favicon.ico" 
                alt="Profit Pulse" 
                width={32}
                height={32}
                className="rounded"
              />
            </div>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Product Not Found</h2>
            <p className="text-gray-600 mb-4 text-sm">This product is no longer available.</p>
            <button
              onClick={() => router.back()}
              className="inline-flex items-center gap-2 bg-linear-to-r from-emerald-500 to-emerald-600 text-white px-5 py-2.5 rounded-lg font-medium hover:shadow-md transition-all duration-200 text-sm"
            >
              <FiArrowLeft size={14} />
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Order Placer state
// Order Placer state
// Order Placer state
if (showOrderPlacer) {
  if (mode === 'modal') {
    return (
      <div className="fixed  inset-0 z-100 flex items-center justify-center bg-slate-900/70">
        <div className="relative  bg-white rounded-xl shadow-xl w-full max-w-4xl mx-4 h-[90vh] overflow-hidden">
          {/* Header with back button */}
          <div className="sticky top-0 z-10 bg-white border-b border-gray-100 shadow-sm px-6 py-4">
            <div className="flex items-center">
              <button 
                onClick={() => setShowOrderPlacer(false)}
                className="flex items-center gap-2 text-gray-700 hover:text-emerald-600 transition-colors text-sm"
              >
                <FiArrowLeft size={16} />
                Back to Product
              </button>
              <div className="ml-4">
                <div className="flex items-center gap-2">
                  <div className="relative w-7 h-7">
                    <div className="absolute inset-0 bg-linear-to-r from-emerald-500 to-amber-500 rounded-lg"></div>
                    <div className="absolute inset-0.5 bg-white rounded flex items-center justify-center">
                      <Image 
                        src="/favicon.ico" 
                        alt="Profit Pulse" 
                        width={14}
                        height={14}
                        className="rounded"
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold bg-linear-to-r from-emerald-600 to-amber-600 bg-clip-text text-transparent">
                    Profit Pulse
                  </span>
                </div>
              </div>
              <button
                onClick={handleModalClose}
                className="ml-auto p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
              >
                <FiX className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </div>
          
          {/* Order Placer */}
          <div className="h-full overflow-y-auto px-6 py-4">
            <OrderPlacer
              product={product}
              quantity={quantity}
              onSuccess={(orderId) => {
                handleOrderSuccess();
                // Optional: Show success message in modal
                alert(`Order ${orderId} placed successfully!`);
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // Page mode rendering remains the same
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <button 
          onClick={() => setShowOrderPlacer(false)}
          className="flex items-center gap-2 text-gray-700 hover:text-emerald-600 mb-6 transition-colors text-sm"
        >
          <FiArrowLeft size={16} />
          Back to Product
        </button>
        
        <OrderPlacer
          product={product}
          quantity={quantity}
          onSuccess={handleOrderSuccess}
        />
      </div>
    </div>
  );
}

  const discount = calculateDiscount();

  // Product content component with correct layout order
  const ProductContent = () => (
    <>
      {/* Header for page mode */}
      {mode === 'page' && (
        <header className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <button 
                onClick={() => router.back()}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FiArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              
              <div className="flex items-center gap-2">
                <div className="relative w-7 h-7">
                  <div className="absolute inset-0 bg-linear-to-r from-emerald-500 to-amber-500 rounded-lg"></div>
                  <div className="absolute inset-0.5 bg-white rounded flex items-center justify-center">
                    <Image 
                      src="/favicon.ico" 
                      alt="Profit Pulse" 
                      width={14}
                      height={14}
                      className="rounded"
                    />
                  </div>
                </div>
                <span className="text-base font-semibold bg-linear-to-r from-emerald-600 to-amber-600 bg-clip-text text-transparent">
                  Profit Pulse
                </span>
              </div>
              
              <div className="w-9"></div>
            </div>
          </div>
        </header>
      )}

      {/* Main Content - Reordered for mobile */}
      <div className={`${mode === 'page' ? 'max-w-7xl mx-auto px-4 py-4' : 'p-4'}`}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Images and Specifications */}
          <div className="space-y-6 lg:space-y-6">
            {/* Product Details - Moved here for mobile order */}
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm lg:hidden">
              <div className="space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-semibold rounded-full border border-amber-200">
                    <FiTag className="w-2.5 h-2.5" />
                    <span>{product.category}</span>
                  </span>
                </div>

                <h1 className="text-xl font-semibold text-gray-900 leading-snug">
                  {product.product_name}
                </h1>
                
                <div className="flex items-center gap-4">
                  <span className="text-xl font-bold text-gray-900">
                    <FaRupeeSign className="inline w-3.5 h-3.5 mr-1" />
                    {product.price.toLocaleString()}
                  </span>
                  {product.compare_price && product.compare_price > product.price && (
                    <span className="text-base text-gray-500 line-through">
                      <FaRupeeSign className="inline w-3 h-3 mr-0.5" />
                      {product.compare_price.toLocaleString()}
                    </span>
                  )}
                </div>

                {/* Status Badges */}
                <div className="flex flex-wrap gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    product.stock_quantity > 0 
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-red-100 text-red-700 border border-red-200'
                  }`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      product.stock_quantity > 0 ? 'bg-emerald-500' : 'bg-red-500'
                    }`}></div>
                    {product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>

                <p className="text-gray-700 text-sm leading-relaxed">
                  {product.description}
                </p>
              </div>
            </div>

            {/* Main Image */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="relative flex items-center justify-center p-6 min-h-80">
                <div className="relative w-full max-w-xs">
                  <img
                    src={product.product_images[selectedImage]?.image_url}
                    alt={product.product_name}
                    className="w-full h-64 object-contain"
                  />
                  
                  {discount > 0 && (
                    <div className="absolute top-0 left-0 flex items-center gap-1 bg-linear-to-r from-amber-500 to-amber-600 text-white px-3 py-1.5 rounded-br-md shadow-md text-sm">
                      <span className="font-bold">{discount}% OFF</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Thumbnails */}
            {product.product_images.length > 1 && (
              <div className="bg-white rounded-lg border border-gray-200 p-3">
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {product.product_images.map((image, index) => (
                    <button
                      key={image.id}
                      onClick={() => setSelectedImage(index)}
                      className={`shrink-0 w-14 h-14 rounded-md overflow-hidden border transition-all ${
                        selectedImage === index 
                          ? 'border-emerald-500 shadow-sm' 
                          : 'border-gray-200 hover:border-amber-400'
                      }`}
                    >
                      <img
                        src={image.image_url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Specifications */}
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
              <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></div>
                Specifications
              </h3>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-lg border border-amber-100">
                    <div className="p-2 bg-amber-100 rounded">
                      <FaWeight className="w-4 h-4 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-xs text-amber-700 font-medium">Weight</p>
                      <p className="text-sm font-semibold text-gray-900">{product.weight_kg} kg</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                    <div className="p-2 bg-emerald-100 rounded">
                      <FaRulerCombined className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs text-emerald-700 font-medium">Dimensions</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {product.length_cm}×{product.width_cm}×{product.height_cm} cm
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="p-2 bg-gray-100 rounded">
                      <FiPackage className="w-4 h-4 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-700 font-medium">SKU</p>
                      <p className="text-sm font-semibold text-gray-900 font-mono">{product.sku}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="p-2 bg-gray-100 rounded">
                      <FiTag className="w-4 h-4 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-700 font-medium">Category</p>
                      <p className="text-sm font-semibold text-gray-900">{product.category}</p>
                    </div>
                  </div>
                </div>

                {product.tags && product.tags.length > 0 && (
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-700 font-medium mb-2">Product Tags</p>
                    <div className="flex flex-wrap gap-1.5">
                      {product.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="px-2.5 py-1 bg-white border border-gray-200 text-gray-700 text-xs rounded-md font-medium hover:border-amber-300 transition-colors"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Product Details and Order Summary */}
          <div className="space-y-6 lg:space-y-6">
            {/* Product Details - Desktop version */}
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hidden lg:block">
              <div className="space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-semibold rounded-full border border-amber-200">
                    <FiTag className="w-2.5 h-2.5" />
                    <span>{product.category}</span>
                  </span>
                </div>

                <h1 className="text-xl font-semibold text-gray-900 leading-snug">
                  {product.product_name}
                </h1>
                
                <div className="flex items-center gap-4">
                  <span className="text-xl font-bold text-gray-900">
                    <FaRupeeSign className="inline w-3.5 h-3.5 mr-1" />
                    {product.price.toLocaleString()}
                  </span>
                  {product.compare_price && product.compare_price > product.price && (
                    <span className="text-base text-gray-500 line-through">
                      <FaRupeeSign className="inline w-3 h-3 mr-0.5" />
                      {product.compare_price.toLocaleString()}
                    </span>
                  )}
                </div>

                {/* Status Badges */}
                <div className="flex flex-wrap gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    product.stock_quantity > 0 
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-red-100 text-red-700 border border-red-200'
                  }`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      product.stock_quantity > 0 ? 'bg-emerald-500' : 'bg-red-500'
                    }`}></div>
                    {product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>

                <p className="text-gray-700 text-sm leading-relaxed">
                  {product.description}
                </p>
              </div>
            </div>

            {/* Order Summary */}
            <div className={`bg-white rounded-xl border border-gray-200 p-4 shadow-lg ${
              mode === 'page' ? 'sticky top-4' : ''
            }`}>
              <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <div className="w-2 h-2 bg-linear-to-r from-amber-500 to-emerald-500 rounded-full"></div>
                Order Details
              </h3>
              
              <div className="space-y-4">
                {/* Quantity Selector */}
                <div>
                  <p className="text-sm font-semibold text-gray-900 mb-3">Select Quantity</p>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleDecrement}
                      disabled={quantity <= 1}
                      className="w-10 h-10 border border-gray-300 rounded-lg flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:border-amber-500 hover:bg-amber-50 transition-all duration-200 font-semibold"
                    >
                      -
                    </button>
                    <span className="w-16 text-center font-semibold text-gray-900 bg-linear-to-r from-amber-50 to-emerald-50 py-2.5 rounded-lg border border-transparent">
                      {quantity}
                    </span>
                    <button
                      onClick={handleIncrement}
                      disabled={quantity >= product.stock_quantity}
                      className="w-10 h-10 border border-gray-300 rounded-lg flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:border-emerald-500 hover:bg-emerald-50 transition-all duration-200 font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Order Summary */}
                <div className="border-t border-gray-200 pt-4 space-y-3">
                  <h4 className="font-semibold text-gray-900 mb-3 text-sm">Order Summary</h4>
                  
                  <div className="flex justify-between items-center py-1">
                    <span className="text-gray-600 text-sm">Unit Price</span>
                    <span className="font-medium text-gray-900 text-sm">
                      <FaRupeeSign className="inline w-2.5 h-2.5 mr-1" />
                      {product.price.toLocaleString()}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center py-1">
                    <span className="text-gray-600 text-sm">Quantity</span>
                    <span className="font-medium text-gray-900 text-sm">{quantity}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 border-t border-gray-100 pt-3">
                    <span className="text-gray-800 font-semibold text-sm">Total Price</span>
                    <span className="font-bold text-gray-900">
                      <FaRupeeSign className="inline w-3.5 h-3.5 mr-1" />
                      {(product.price * quantity).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Buy Button - Always visible in modal, hidden on mobile in page mode */}
                <div className={`pt-2 ${mode === 'page' ? 'hidden md:block' : ''}`}>
                  <button
                    onClick={handleBuyNow}
                    disabled={product.stock_quantity === 0}
                    className="w-full flex items-center justify-center gap-2 bg-linear-to-r from-emerald-500 to-amber-500 hover:from-emerald-600 hover:to-amber-600 text-white py-3 px-4 rounded-lg font-semibold text-base shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    <FaShoppingCart className="w-4 h-4" />
                    Buy Now - ₹{(product.price * quantity).toLocaleString()}
                    <IoIosArrowForward className="w-4 h-4" />
                  </button>
                  
                  {product.stock_quantity > 0 && (
                    <p className="text-center text-xs text-emerald-600 font-medium flex items-center justify-center gap-1.5 mt-2">
                      <FaTruck className="w-3 h-3" />
                      Free shipping on orders above ₹499
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  // Mobile Bottom Bar for page mode only
  const MobileBottomBar = () => (
    mode === 'page' && (
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg md:hidden">
        <div className="max-w-7xl mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-600">Total</div>
              <div className="text-lg font-bold bg-linear-to-r from-emerald-600 to-amber-600 bg-clip-text text-transparent">
                ₹{(product.price * quantity).toLocaleString()}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                <button
                  onClick={handleDecrement}
                  disabled={quantity <= 1}
                  className="w-8 h-8 bg-gray-50 text-gray-600 disabled:opacity-30 transition-colors text-sm"
                >
                  −
                </button>
                <div className="w-10 h-8 flex items-center justify-center bg-white">
                  <span className="font-semibold text-sm">{quantity}</span>
                </div>
                <button
                  onClick={handleIncrement}
                  disabled={quantity >= Math.min(product.stock_quantity, 10)}
                  className="w-8 h-8 bg-gray-50 text-gray-600 disabled:opacity-30 transition-colors text-sm"
                >
                  +
                </button>
              </div>
              
              <button
                onClick={handleBuyNow}
                disabled={product.stock_quantity === 0}
                className="flex items-center gap-1.5 bg-linear-to-r from-emerald-500 to-amber-500 text-white px-4 py-2.5 rounded-lg font-semibold shadow-md disabled:opacity-50 text-sm"
              >
                <FaShoppingCart className="w-3.5 h-3.5" />
                Buy
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  );

  // Modal mode
  if (mode === 'modal') {
    return (
      <div 
        className={`fixed inset-0 z-50 flex items-center justify-center transition-all duration-200 ${
          isClosing ? 'bg-slate-900/0' : 'bg-slate-900/70'
        }`}
        onClick={handleBackdropClick}
      >
        <div 
          ref={modalRef}
          className={`relative bg-white rounded-xl shadow-xl w-full max-w-5xl mx-4 h-[90vh] overflow-hidden transition-all duration-200 transform ${
            isClosing ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal close button */}
          <button
            onClick={handleModalClose}
            className="absolute top-4 right-4 z-50 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition-all duration-200 hover:scale-105"
          >
            <FiX className="w-5 h-5 text-gray-600" />
          </button>
          
          <div className="h-full overflow-y-auto pt-2">
            <div className="px-5 pb-6">
              <ProductContent />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Page mode
  return (
    <div className="min-h-screen bg-white pb-20 md:pb-0">
      <ProductContent />
      <MobileBottomBar />
    </div>
  );
}