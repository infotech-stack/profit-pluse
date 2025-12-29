// app/dashboard/member/products/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FiArrowLeft, FiShare2, FiShoppingCart, FiPackage, FiTag,  FiTrendingUp,  FiAward, FiHeart, FiCopy } from 'react-icons/fi';
import { FaRupeeSign, FaWeight, FaRulerCombined, FaTruck } from 'react-icons/fa';
import { IoWarningOutline } from 'react-icons/io5';
import { Product } from '@/src/types/products';
import { useAuth } from '@/src/lib/auth-context';

export default function ProductDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [productId, setProductId] = useState<string | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [showShareToast, setShowShareToast] = useState(false);
   const { user } = useAuth();
  useEffect(() => {
    if (params && params.id) {
      setProductId(params.id as string);
    }
  }, [params]);

  useEffect(() => {
    if (productId) {
      fetchProduct();
    }
  }, [productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/user/products/${productId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch product');
      }
      
      const data = await response.json();
      
      if (data.success) {
        setProduct(data.product);
      } else {
        console.error('Error fetching product:', data.error);
      }
    } catch (error) {
      console.error('Error fetching product:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShareProduct = async () => {
    if (!product) return;
    
    const shareUrl = `${window.location.origin}/shared-products/${product.id}?ref=${user?.id}`;
    //${window.location.origin}/shared-products/${product.id}?ref=${user?.id}
    
    try {
      if (navigator.share) {
        // Use Web Share API if available
        await navigator.share({
          title: product.product_name,
          text: product.description,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        // Fallback to clipboard
        await navigator.clipboard.writeText(shareUrl);
        setShowShareToast(true);
        setTimeout(() => setShowShareToast(false), 3000);
      } else {
        // Final fallback
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setShowShareToast(true);
        setTimeout(() => setShowShareToast(false), 3000);
      }
    } catch (error) {
      console.error('Error sharing product:', error);
    }
  };

  const handlePlaceOrder = () => {
    if (!product) return;
    const orderData = {
      productId: product.id,
      productName: product.product_name,
      price: product.price,
      quantity: quantity,
      commission: product.commission_value,
      businessValue: product.business_value
    };
    sessionStorage.setItem('currentOrder', JSON.stringify(orderData));
    router.push('/dashboard/member/orders/new');
  };

  const incrementQuantity = () => {
    if (product && quantity < product.stock_quantity) {
      setQuantity(quantity + 1);
    }
  };

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  const toggleWishlist = () => {
    setIsWishlisted(!isWishlisted);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-amber-50 via-white to-emerald-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-6 bg-linear-to-r from-amber-200 to-emerald-200 rounded-full w-48 mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="h-96 bg-linear-to-r from-amber-100 to-emerald-100 rounded-2xl"></div>
                <div className="h-24 bg-linear-to-r from-amber-100 to-emerald-100 rounded-2xl"></div>
              </div>
              <div className="space-y-4">
                <div className="h-64 bg-linear-to-r from-amber-100 to-emerald-100 rounded-2xl"></div>
                <div className="h-48 bg-linear-to-r from-amber-100 to-emerald-100 rounded-2xl"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-linear-to-br from-amber-50 via-white to-emerald-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-20 text-center">
            <div className="w-24 h-24 bg-linear-to-r from-amber-200 to-emerald-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <FiPackage className="w-12 h-12 text-amber-600" />
            </div>
            <h2 className="text-2xl font-bold bg-linear-to-r from-amber-600 to-emerald-600 bg-clip-text text-transparent mb-4">
              Product Not Found
            </h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              The product you're looking for doesn't exist or may have been removed.
            </p>
            <button
              onClick={() => router.back()}
              className="inline-flex items-center gap-3 px-8 py-4 bg-linear-to-r from-amber-500 to-emerald-500 text-white rounded-xl font-semibold hover:from-amber-600 hover:to-emerald-600 transition-all duration-300 transform hover:-translate-y-1 shadow-lg hover:shadow-xl"
            >
              <FiArrowLeft className="w-5 h-5" />
              Back to Products
            </button>
          </div>
        </div>
      </div>
    );
  }

  const primaryImage = product.product_images.find(img => img.is_primary) || product.product_images[0];
  const otherImages = product.product_images.filter(img => img !== primaryImage);
  const discountPercentage = product.compare_price 
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100)
    : 0;

  return (
    <div className="min-h-screen ">
      {/* Share Success Toast */}
      {showShareToast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 px-6 py-4 bg-white border border-emerald-200 rounded-xl shadow-lg animate-in slide-in-from-right-8">
          <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
            <FiCopy className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-emerald-700 font-medium">Link copied to clipboard!</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="group inline-flex items-center gap-3 px-2 py-2 bg-white rounded-xl border border-gray-200 hover:border-amber-300 shadow-sm hover:shadow-md transition-all duration-300"
          >
            <div className="flex items-center justify-center w-7 h-7 bg-amber-50 rounded-lg group-hover:bg-amber-100 transition-colors">
              <FiArrowLeft className="w-3 h-3 text-amber-600" />
            </div>
            <span className="font-medium text-sm text-gray-700 group-hover:text-amber-700 transition-colors">
              Back to Products
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Left Column - Images */}
          <div className="space-y-6">
            {/* Main Image */}
            <div className="bg-white rounded-2xl border border-gray-200/60 p-6 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="relative aspect-square bg-linear-to-br from-amber-50 to-emerald-50 rounded-xl overflow-hidden group">
                {primaryImage ? (
                  <img
                    src={primaryImage.image_url}
                    alt={product.product_name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <FiPackage className="w-20 h-20 text-amber-300" />
                  </div>
                )}
                
                {/* Discount Badge */}
                {discountPercentage > 0 && (
                  <div className="absolute top-4 left-4">
                    <span className="px-4 py-2 bg-linear-to-r from-amber-500 to-amber-600 text-white font-bold rounded-full shadow-lg">
                      {discountPercentage}% OFF
                    </span>
                  </div>
                )}
                
                {/* Action Buttons */}
                <div className="absolute top-4 right-4 flex flex-col gap-2">
                  <button
                    onClick={toggleWishlist}
                    className="p-3 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110"
                  >
                    {isWishlisted ? (
                      <FiHeart className="w-5 h-5 text-amber-500 fill-amber-500" />
                    ) : (
                      <FiHeart className="w-5 h-5 text-gray-600 hover:text-amber-500 transition-colors" />
                    )}
                  </button>
                  <button
                    onClick={handleShareProduct}
                    className="p-3 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110"
                  >
                    <FiShare2 className="w-5 h-5 text-gray-600 hover:text-emerald-500 transition-colors" />
                  </button>
                </div>
              </div>
            </div>

            {/* Thumbnails */}
            {otherImages.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-200/60 p-6 shadow-sm">
                <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <div className="w-2 h-2 bg-amber-400 rounded-full"></div>
                  Product Gallery
                </h3>
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
                  {otherImages.map((image, index) => (
                    <button
                      key={image.id}
                      onClick={() => setSelectedImageIndex(index + 1)}
                      className="shrink-0 w-20 h-20 border-2 border-gray-200 rounded-xl overflow-hidden hover:border-amber-400 transition-all duration-300 transform hover:scale-105"
                    >
                      <img
                        src={image.image_url}
                        alt={`${product.product_name} ${index + 2}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Specifications */}
            <div className="bg-white rounded-2xl border border-gray-200/60 p-6 shadow-sm">
              <h3 className="text-base font-semibold text-gray-900 mb-6 flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                Specifications
              </h3>
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-4 p-4 bg-amber-50 rounded-xl border border-amber-100">
                    <div className="p-3 bg-amber-100 rounded-lg">
                      <FaWeight className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm text-amber-700 font-medium">Weight</p>
                      <p className="text-base font-bold text-gray-900">{product.weight_kg} kg</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                    <div className="p-3 bg-emerald-100 rounded-lg">
                      <FaRulerCombined className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm text-emerald-700 font-medium">Dimensions</p>
                      <p className="text-base font-bold text-gray-900">
                        {product.length_cm}×{product.width_cm}×{product.height_cm} cm
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="p-3 bg-gray-100 rounded-lg">
                      <FiPackage className="w-5 h-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-700 font-medium">SKU</p>
                      <p className="text-base font-bold text-gray-900 font-mono">{product.sku}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="p-3 bg-gray-100 rounded-lg">
                      <FiTag className="w-5 h-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-700 font-medium">Category</p>
                      <p className="text-base font-bold text-gray-900">{product.category}</p>
                    </div>
                  </div>
                </div>

                {product.tags && product.tags.length > 0 && (
                  <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                    <p className="text-sm text-gray-700 font-medium mb-3">Product Tags</p>
                    <div className="flex flex-wrap gap-2">
                      {product.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-white border border-gray-200 text-gray-700 text-sm rounded-lg font-medium hover:border-amber-300 transition-colors"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Stock Information */}
            <div className="bg-white rounded-2xl border border-gray-200/60 p-6 shadow-sm">
              <h3 className="text-base font-semibold text-gray-900 mb-6 flex items-center gap-2">
                <div className="w-2 h-2 bg-amber-400 rounded-full"></div>
                Stock Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="text-center p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                  <p className="text-sm text-emerald-700 font-medium mb-2">Available Quantity</p>
                  <p className="text-xl font-bold text-gray-900">{product.stock_quantity} units</p>
                </div>
                <div className="text-center p-4 bg-amber-50 rounded-xl border border-amber-100">
                  <p className="text-sm text-amber-700 font-medium mb-2">Low Stock Alert</p>
                  <p className="text-lg font-bold text-gray-900">{product.low_stock_threshold} units</p>
                </div>
              </div>
              {product.stock_quantity <= product.low_stock_threshold && (
                <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                  <div className="flex items-center gap-3">
                    <IoWarningOutline className="w-5 h-5 text-amber-600" />
                    <p className="text-amber-700 font-medium">Low stock warning</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Details */}
          <div className="space-y-6">
            {/* Product Header */}
            <div className="bg-white rounded-2xl border border-gray-200/60 p-6 shadow-sm">
              <div className="flex flex-col space-y-6">
                <div>
                  <span className="inline-flex  items-center gap-2 px-3 py-1 bg-amber-100 text-amber-700 font-semibold rounded-full border border-amber-200">
                    <FiTag className="w-3 h-3" />
                    <span className='text-sm'>{product.category}</span>
                  </span>
                </div>

                <h1 className="text-2xl font-bold bg-linear-to-r from-amber-600 to-emerald-600 bg-clip-text text-transparent leading-tight">
                  {product.product_name}
                </h1>
                
                <div className="flex items-center gap-6">
                  <span className="text-2xl sm:text-3xl font-bold text-gray-900">
                    <FaRupeeSign className="inline w-4 h-4 mr-1" />
                    {product.price.toLocaleString()}
                  </span>
                  {product.compare_price && product.compare_price > product.price && (
                    <span className="text-lg text-gray-500 line-through">
                      <FaRupeeSign className="inline w-3 h-3 mr-1" />
                      {product.compare_price.toLocaleString()}
                    </span>
                  )}
                </div>

                {/* Status Badges */}
                <div className="flex flex-wrap gap-3">
                  <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold ${
                    product.product_status === 'active' 
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-100 text-amber-700 border border-amber-200'
                  }`}>
                    <div className={`w-2 h-2 rounded-full ${
                      product.product_status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}></div>
                    {product.product_status}
                  </span>
                  
                  <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold ${
                    product.stock_quantity > 0 
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-red-100 text-red-700 border border-red-200'
                  }`}>
                    <div className={`w-2 h-2 rounded-full ${
                      product.stock_quantity > 0 ? 'bg-emerald-500' : 'bg-red-500'
                    }`}></div>
                    {product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>

                <p className="text-gray-700 leading-relaxed">
                  {product.description}
                </p>
              </div>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-linear-to-br from-amber-500 to-amber-600 rounded-2xl p-6 text-white shadow-lg">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                    <FiTrendingUp className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-amber-100 font-medium">Commission</span>
                    <p className="text-xl font-bold mt-1">
                      <FaRupeeSign className="inline w-4 h-4 mr-1" />
                      {product.commission_value.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-linear-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white shadow-lg">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                    <FiAward className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-emerald-100 font-medium">Business Value</span>
                    <p className="text-xl font-bold mt-1">
                      {product.business_value.toLocaleString()} PV
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Section */}
            <div className="bg-white rounded-2xl border border-gray-200/60 p-6 shadow-xl sticky top-6">
              <h3 className="text-lg font-bold text-gray-900 mb-8 flex items-center gap-3">
                <div className="w-3 h-3 bg-linear-to-r from-amber-500 to-emerald-500 rounded-full"></div>
                Order Details
              </h3>
              
              <div className="space-y-8">
                {/* Quantity Selector */}
                <div>
                  <p className="text-sm font-semibold text-gray-900 mb-4">Select Quantity</p>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={decrementQuantity}
                      disabled={quantity <= 1}
                      className="w-12 h-12 border-2 border-gray-300 rounded-xl flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:border-amber-500 hover:bg-amber-50 transition-all duration-200 font-bold text-lg"
                    >
                      -
                    </button>
                    <span className="w-20 text-center text-lg font-bold text-gray-900 bg-linear-to-r from-amber-50 to-emerald-50 py-3 rounded-xl border-2 border-transparent">
                      {quantity}
                    </span>
                    <button
                      onClick={incrementQuantity}
                      disabled={quantity >= product.stock_quantity}
                      className="w-12 h-12 border-2 border-gray-300 rounded-xl flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:border-emerald-500 hover:bg-emerald-50 transition-all duration-200 font-bold text-lg"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Order Summary */}
                <div className="border-t border-gray-200 pt-8 space-y-4">
                  <h4 className="font-bold text-gray-900 mb-4">Order Summary</h4>
                  
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-600">Unit Price</span>
                    <span className="font-semibold text-gray-900">
                      <FaRupeeSign className="inline w-3 h-3 mr-1" />
                      {product.price.toLocaleString()}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-600">Quantity</span>
                    <span className="font-semibold text-gray-900">{quantity}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-3 border-t border-gray-100 pt-4 mt-2">
                    <span className="text-gray-800 font-bold">Total Price</span>
                    <span className="text-lg font-bold text-gray-900">
                      <FaRupeeSign className="inline w-4 h-4 mr-1" />
                      {(product.price * quantity).toLocaleString()}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 bg-amber-50 rounded-xl px-4">
                    <span className="text-amber-700 font-semibold">Total Commission</span>
                    <span className="font-bold text-amber-700">
                      <FaRupeeSign className="inline w-3 h-3 mr-1" />
                      {(product.commission_value * quantity).toLocaleString()}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center bg-emerald-50 rounded-xl px-4 py-3">
                    <span className="text-emerald-700 font-semibold">Business Value</span>
                    <span className="font-bold text-emerald-700">
                      {(product.business_value * quantity).toLocaleString()} PV
                    </span>
                  </div>
                </div>

                {/* Order Button */}
                <button
                  onClick={handlePlaceOrder}
                  disabled={product.stock_quantity === 0}
                  className="w-full flex items-center justify-center gap-3 py-4 px-8 bg-linear-to-r from-amber-500 to-emerald-500 text-white rounded-xl font-bold hover:from-amber-600 hover:to-emerald-600 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transition-all duration-300 transform hover:-translate-y-1 shadow-lg hover:shadow-xl"
                >
                  <FiShoppingCart className="w-5 h-5" />
                  {product.stock_quantity === 0 ? 'Out of Stock' : 'Place Order Now'}
                </button>

                {product.stock_quantity > 0 && (
                  <p className="text-center text-sm text-emerald-600 font-medium flex items-center justify-center gap-2">
                    <FaTruck className="w-4 h-4" />
                    Free shipping on orders above ₹499
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}