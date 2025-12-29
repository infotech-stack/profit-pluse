//app/dashboard/member/products/page.tsx

'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  Search, Eye, Share2, Package, ChevronLeft, 
  ChevronRight, ChevronDown, Zap, LayoutGrid, 
  ArrowUpDown, Info, CheckCircle2, AlertCircle, ShoppingBag
} from 'lucide-react';
import { Product } from '@/src/types/products';
import { useAuth } from '@/src/lib/auth-context';
import { LoadingState } from '@/app/components/common/loadingState';
import { FaRupeeSign } from 'react-icons/fa';

export default function UserProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 6;

  const { user } = useAuth();

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/user/products');
      if (!response.ok) throw new Error('Failed to fetch products');
      const data = await response.json();
      if (data.success) setProducts(data.products || []);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // --- Logic: Filter & Sort ---
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || product.product_status === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case 'name': return a.product_name.localeCompare(b.product_name);
      case 'price-low': return a.price - b.price;
      case 'price-high': return b.price - a.price;
      case 'commission': return b.commission_value - a.commission_value;
      default: return 0;
    }
  });

  // --- Pagination ---
  const indexOfLastProduct = currentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const currentProducts = sortedProducts.slice(indexOfFirstProduct, indexOfLastProduct);
  const totalPages = Math.ceil(sortedProducts.length / productsPerPage);

  const handleShareProduct = (product: Product) => {
    const shareUrl = `${window.location.origin}/shared-products/${product.id}?ref=${user?.id}`;
    if (navigator.share) {
      navigator.share({ title: product.product_name, url: shareUrl });
    } else {
      navigator.clipboard.writeText(shareUrl);
      alert('Product link copied! Share with friends to earn commissions.');
    }
  };

  if (loading) return <LoadingState message="Loading catalog..." />;

  return (
    <div className="min-h-screen space-y-8 animate-in fade-in duration-500 pb-12 px-2 md:px-0">
      
      {/* Upper Header Section */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-500 font-bold text-xs tracking-widest uppercase">
            <ShoppingBag className="w-4 h-4" />
            Stock Inventory
          </div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">
            Product <span className="text-emerald-600">Catalog</span>
          </h1>
          <p className="text-gray-500 font-medium">Browse and share premium items to build your business network.</p>
        </div>

        <div className="bg-white border border-emerald-100 p-2 rounded-2xl flex items-center gap-4 shadow-sm">
            <div className="bg-emerald-50 text-emerald-600 p-2 rounded-xl">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div className="pr-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase">Total Items</p>
              <p className="text-sm font-black text-gray-800">{sortedProducts.length} Available</p>
            </div>
        </div>
      </header>

      {/* Modern Filter & Search Bar */}
      <section className="bg-white rounded-2xl  shadow-sm  p-5">
        <div className="flex flex-col lg:flex-row gap-5">
          <div className="relative flex-1 group">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-emerald-500 transition-colors" />
            <input
              type="text"
              placeholder="Search by name, SKU or keyword..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-14 pr-6 py-4 bg-gray-50 border-transparent rounded-2xl text-sm font-bold text-gray-800 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-emerald-500/10 transition-all outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 lg:w-48">
              <select
                value={selectedCategory}
                onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
                className="w-full appearance-none pl-6 pr-12 py-4 bg-gray-50 border-transparent rounded-2xl text-sm font-bold text-gray-700 cursor-pointer outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all"
              >
                <option value="all">All Status</option>
                <option value="active">Active Items</option>
                <option value="draft">Drafts</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            <div className="relative flex-1 lg:w-48">
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }}
                className="w-full appearance-none pl-6 pr-12 py-4 bg-gray-50 border-transparent rounded-2xl text-sm font-bold text-gray-700 cursor-pointer outline-none focus:ring-2 focus:ring-amber-500/10 transition-all"
              >
                <option value="name">Sort: A - Z</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="commission">Top Earnings</option>
              </select>
              <ArrowUpDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      {currentProducts.length === 0 ? (
        <div className="py-20 bg-white rounded-[3rem] border-2 border-dashed border-gray-100 flex flex-col items-center justify-center text-center">
          <div className="w-20 h-20 bg-gray-50 text-gray-300 rounded-3xl flex items-center justify-center mb-6">
            <Package className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No products found</h3>
          <p className="text-gray-500 max-w-sm mb-8 font-medium">We couldn't find any products matching your current filters.</p>
          <button 
            onClick={() => { setSearchTerm(''); setSelectedCategory('all'); }}
            className="px-10 py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {currentProducts.map((product) => (
            <div key={product.id} className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-2xl hover:border-emerald-100 transition-all duration-500 overflow-hidden flex flex-col">
              
              {/* Image Section */}
              <div className="relative h-64 bg-gray-50 overflow-hidden">
                {product.product_images?.length > 0 ? (
                  <img
                    src={product.product_images.find(img => img.is_primary)?.image_url || product.product_images[0].image_url}
                    alt={product.product_name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-12 h-12 text-gray-200" />
                  </div>
                )}
                
                {/* Visual Badges */}
                <div className="absolute top-5 left-5">
                  <span className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                    product.product_status === 'active' 
                      ? 'bg-white text-emerald-600 border-emerald-100 shadow-sm' 
                      : 'bg-white text-amber-600 border-amber-100 shadow-sm'
                  }`}>
                    {product.product_status === 'active' ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                    {product.product_status}
                  </span>
                </div>

                <div className="absolute bottom-5 right-5">
                  <div className="bg-amber-500 text-white px-4 py-2 rounded-xl shadow-lg flex items-center gap-2">
                    <Zap className="w-4 h-4 fill-white" />
                    <span className="text-xs font-black uppercase">{product.business_value} PV</span>
                  </div>
                </div>
              </div>

              {/* Content Section */}
              <div className="p-8 flex-1 flex flex-col">
                <div className="mb-6 flex-1">
                  <h3 className="text-xl font-black text-gray-900 mb-3 group-hover:text-emerald-600 transition-colors line-clamp-1">
                    {product.product_name}
                  </h3>
                  <p className="text-sm text-gray-500 font-medium line-clamp-2 leading-relaxed">
                    {product.description || 'Premium curated items designed for high business value and network scalability.'}
                  </p>
                </div>

                <div className="space-y-6">
                  {/* Pricing Details */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100/50">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Price</p>
                      <span className="text-2xl font-black text-gray-900 flex items-center gap-1">
                        <FaRupeeSign className="w-4 h-4" />{product.price}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-emerald-500 uppercase mb-1">Direct Profit</p>
                      <div className="text-lg font-black text-emerald-600">
                        +₹{product.commission_value}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => window.location.href = `/dashboard/member/products/${product.id}`}
                      className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-gray-900 transition-all active:scale-95 shadow-lg shadow-emerald-50"
                    >
                      <Eye className="w-4 h-4" /> View Details
                    </button>
                    <button
                      onClick={() => handleShareProduct(product)}
                      className="p-4 bg-white border border-gray-200 rounded-2xl text-gray-400 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 transition-all active:scale-95 group/share"
                    >
                      <Share2 className="w-5 h-5 group-hover/share:scale-110 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modern Pagination Footer */}
      <footer className="pt-10 border-t border-gray-100 flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex items-center gap-4 bg-white px-6 py-3 rounded-2xl border border-gray-50 shadow-sm">
          <Info className="w-4 h-4 text-emerald-500" />
          <p className="text-xs font-bold text-gray-400">
            Showing <span className="text-gray-900 font-black">{indexOfFirstProduct + 1} - {Math.min(indexOfLastProduct, sortedProducts.length)}</span> of {sortedProducts.length} items
          </p>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-3 bg-white border border-gray-100 rounded-xl disabled:opacity-30 hover:bg-gray-50 transition-colors text-gray-600"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            <div className="flex gap-2">
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`w-11 h-11 rounded-xl text-sm font-black transition-all ${
                    currentPage === i + 1 
                      ? 'bg-emerald-600 text-white shadow-xl shadow-emerald-100' 
                      : 'bg-white text-gray-400 hover:bg-gray-50 border border-gray-100'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
    
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-3 bg-white border border-gray-100 rounded-xl disabled:opacity-30 hover:bg-gray-50 transition-colors text-gray-600"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}