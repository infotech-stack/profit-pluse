//app/dashboard/customer/products/page.tsx

'use client';

import ProductView from '@/app/components/shared-productsView';
import { useState, useEffect } from 'react';
import {
  FiSearch, FiPackage, FiChevronLeft, FiChevronRight, 
  FiGrid, FiList,  FiHeart
} from 'react-icons/fi';
import {
  TbShieldCheck, TbStarFilled
} from 'react-icons/tb';
import { IoSparkles } from 'react-icons/io5';
import { MdOutlineVerified } from 'react-icons/md';


// --- Types ---
interface Product {
  id: string; 
  product_name: string; 
  sku: string; 
  category: string; 
  description: string;
  price: number; 
  compare_price: number; 
  stock_quantity: number;
  product_images: { id: string; image_url: string; is_primary: boolean; }[];
  created_at: string;
}

interface Category { 
  id: string; 
  name: string; 
  count: number; 
}

// --- Local Storage Keys ---
const FAVORITES_KEY = 'user_favorites';

// --- Helpers ---
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', { 
    style: 'currency', 
    currency: 'INR', 
    maximumFractionDigits: 0 
  }).format(amount);
};

const getProductMeta = (product: Product) => {
  const primaryImage = product.product_images?.find(img => img.is_primary) || product.product_images?.[0];
  const isOutOfStock = product.stock_quantity === 0;
  const discount = product.compare_price > product.price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : 0;
  return { primaryImage, isOutOfStock, discount };
};

const getFavorites = (): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const favorites = localStorage.getItem(FAVORITES_KEY);
    return favorites ? JSON.parse(favorites) : [];
  } catch (error) {
    console.error('Error reading favorites:', error);
    return [];
  }
};

const saveFavorites = (favorites: string[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch (error) {
    console.error('Error saving favorites:', error);
  }
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [favorites, setFavorites] = useState<string[]>([]);
  
  const [filters, setFilters] = useState({
    category: 'all', 
    search: '', 
    sortBy: 'featured'
  });

  useEffect(() => {
    setFavorites(getFavorites());
  }, []);

  useEffect(() => { 
    fetchProducts(); 
  }, []);

  useEffect(() => { 
    filterProducts(); 
    setCurrentPage(1); 
  }, [filters, products]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/user/products');
      const data = await res.json();
      if (data.success && data.products) {
        setProducts(data.products);
        const catMap = new Map<string, number>();
        data.products.forEach((p: Product) => 
          p.category && catMap.set(p.category, (catMap.get(p.category) || 0) + 1)
        );
        setCategories(Array.from(catMap.entries()).map(([name, count]) => ({
          id: name.toLowerCase().replace(/ /g, '-'), 
          name, 
          count
        })));
      }
    } catch (e) { 
      console.error(e); 
    } finally { 
      setLoading(false); 
    }
  };

  const filterProducts = () => {
    let filtered = products.filter(p => {
      const matchCat = filters.category === 'all' || p.category.toLowerCase() === filters.category.toLowerCase();
      const s = filters.search.toLowerCase();
      const matchSearch = !s || p.product_name.toLowerCase().includes(s);
      return matchCat && matchSearch;
    });

    if (filters.sortBy === 'price-low') filtered.sort((a, b) => a.price - b.price);
    else if (filters.sortBy === 'price-high') filtered.sort((a, b) => b.price - a.price);
    else if (filters.sortBy === 'newest') filtered.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    setFilteredProducts(filtered);
  };

  const updateFilter = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };
  
  const toggleFavorite = (productId: string) => {
    setFavorites(prev => {
      const newFavorites = prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId];
      saveFavorites(newFavorites);
      return newFavorites;
    });
  };

  const isFavorite = (productId: string) => favorites.includes(productId);
  
  const productsPerPage = 6;
  const currentProducts = filteredProducts.slice(
    (currentPage - 1) * productsPerPage, 
    currentPage * productsPerPage
  );
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="min-h-screen mt-5 shadow bg-white">
      {/* Header */}
      <div className="bg-white border-b border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Premium <span className='text-emerald-600'>Products</span></h1>
              <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                <span className="flex items-center gap-1">
                  <MdOutlineVerified className="text-emerald-500" /> Authorized
                </span>
                <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                <span className="flex items-center gap-1">
                  <IoSparkles className="text-amber-500" /> Top Quality
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-80">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Search products..." 
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  value={filters.search} 
                  onChange={(e) => updateFilter('search', e.target.value)}
                />
              </div>
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                <button 
                  onClick={() => setViewMode('grid')} 
                  className={`p-2 rounded ${viewMode === 'grid' ? 'bg-white text-emerald-600' : 'text-gray-400'}`}
                >
                  <FiGrid />
                </button>
                <button 
                  onClick={() => setViewMode('list')} 
                  className={`p-2 rounded ${viewMode === 'list' ? 'bg-white text-emerald-600' : 'text-gray-400'}`}
                >
                  <FiList />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar */}
            <div className="lg:w-64 space-y-5">
              <div className="bg-white rounded-xl border border-emerald-100">
                <div className="p-4 border-b border-emerald-100">
                  <h3 className="font-semibold text-gray-900">Filters</h3>
                </div>
                
                <div className="p-4 space-y-6">
                  {/* Categories */}
                  <div>
                    <h4 className="text-sm text-gray-600 mb-3">Categories</h4>
                    <div className="space-y-1">
                      <button 
                        onClick={() => updateFilter('category', 'all')}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm ${filters.category === 'all' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-600 hover:bg-gray-50'}`}
                      >
                        All Products ({products.length})
                      </button>
                      {categories.map(cat => (
                        <button 
                          key={cat.id}
                          onClick={() => updateFilter('category', cat.name)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm ${filters.category === cat.name ? 'bg-emerald-50 text-emerald-700' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                          {cat.name} ({cat.count})
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Sorting */}
                  <div>
                    <h4 className="text-sm text-gray-600 mb-3">Sort By</h4>
                    <div className="space-y-1">
                      {[
                        { value: 'featured', label: 'Featured' },
                        { value: 'newest', label: 'Newest' },
                        { value: 'price-low', label: 'Price: Low to High' },
                        { value: 'price-high', label: 'Price: High to Low' }
                      ].map(option => (
                        <button
                          key={option.value}
                          onClick={() => updateFilter('sortBy', option.value)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm ${filters.sortBy === option.value ? 'bg-amber-50 text-amber-700' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Info Card */}
              <div className="bg-linear-to-r from-slate-900 to-slate-900 rounded-xl p-5 text-white">
                <div className="flex items-center gap-3 mb-3">
                  <IoSparkles className="w-6 h-6 text-amber-300" />
                  <div>
                    <h3 className="font-bold">Premium Member</h3>
                    <p className="text-sm opacity-90">Exclusive Deals</p>
                  </div>
                </div>
                <div className="space-y-2 pt-3 border-t border-white/20">
                  <div className="flex items-center gap-2 text-sm">
                    <TbShieldCheck className="text-amber-300" />
                    <span>Free Delivery</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <TbShieldCheck className="text-amber-300" />
                    <span>30-Day Returns</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1">
              {/* Results Count */}
              <div className="mb-6">
                <p className="text-gray-600">
                  Found <span className="font-bold text-gray-900">{filteredProducts.length}</span> products
                </p>
              </div>

              {currentProducts.length > 0 ? (
                <>
                  <div className={viewMode === 'grid' 
                    ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
                    : "space-y-4"
                  }>
                    {currentProducts.map(product => (
                      viewMode === 'grid' 
                        ? <ProductCard 
                            key={product.id} 
                            product={product} 
                            onViewDetails={() => setSelectedId(product.id)}
                            isFavorite={isFavorite(product.id)}
                            toggleFavorite={() => toggleFavorite(product.id)}
                          />
                        : <ProductListCard 
                            key={product.id} 
                            product={product} 
                            onViewDetails={() => setSelectedId(product.id)}
                            isFavorite={isFavorite(product.id)}
                            toggleFavorite={() => toggleFavorite(product.id)}
                          />
                    ))}
                  </div>
                  
                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="mt-8 pt-6 border-t border-gray-200 flex items-center justify-between">
                      <button 
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                      >
                        <FiChevronLeft /> Previous
                      </button>
                      
                      <div className="flex items-center gap-2">
                        {[...Array(totalPages)].map((_, i) => (
                          <button
                            key={i}
                            onClick={() => setCurrentPage(i + 1)}
                            className={`w-8 h-8 rounded-lg ${currentPage === i + 1 ? 'bg-emerald-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                          >
                            {i + 1}
                          </button>
                        ))}
                      </div>
                      
                      <button 
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Next <FiChevronRight />
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState clearFilters={() => setFilters({ category: 'all', search: '', sortBy: 'featured' })} />
              )}
            </div>
          </div>
        </div>
      </div>
      
      {selectedId && (
        <ProductView 
          productId={selectedId} 
          mode="modal" 
          onClose={() => setSelectedId(null)} 
          referralId={null} 
        />
      )}
    </div>
  );
}

// --- Sub Components ---

const LoadingSkeleton = () => (
  <div className="min-h-screen bg-linear-to-b from-emerald-50/30 to-white">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="animate-pulse space-y-8">
        <div className="h-10 bg-gray-200 rounded-lg w-56 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="h-48 bg-gray-200" />
              <div className="p-5">
                <div className="h-5 bg-gray-200 rounded w-3/4 mb-3" />
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-4" />
                <div className="h-10 bg-gray-200 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const EmptyState = ({ clearFilters }: { clearFilters: () => void }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
    <div className="w-20 h-20 mx-auto mb-5 bg-gray-50 rounded-full flex items-center justify-center">
      <FiPackage className="text-4xl text-gray-300" />
    </div>
    <h3 className="text-xl font-bold text-gray-900 mb-2">No Products Found</h3>
    <p className="text-gray-500 mb-6">Try adjusting your search or filters</p>
    <button 
      onClick={clearFilters}
      className="bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-emerald-700"
    >
      Reset Filters
    </button>
  </div>
);

const ProductCard = ({ product, onViewDetails, isFavorite, toggleFavorite }: any) => {
  const { primaryImage, isOutOfStock, discount } = getProductMeta(product);
  
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-all">
      <div className="relative aspect-4/3 bg-gray-50 overflow-hidden">
        {primaryImage ? (
          <img 
            src={primaryImage.image_url} 
            alt={product.product_name} 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <FiPackage className="text-gray-300" size={44} />
          </div>
        )}
        
        {discount > 0 && (
          <div className="absolute top-3 left-3 bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded">
            {discount}% OFF
          </div>
        )}
        
        <button 
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite();
          }}
          className={`absolute top-3 right-3 p-2 rounded-full ${
            isFavorite 
              ? 'bg-rose-500 text-white' 
              : 'bg-white/90 text-gray-600 hover:text-rose-500'
          }`}
        >
          <FiHeart className={isFavorite ? 'fill-current' : ''} />
        </button>
      </div>
      
      <div className="p-4">
        <div className="mb-2">
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
            {product.category}
          </span>
        </div>
        
        <h3 className="font-bold text-gray-900 text-base mb-2 line-clamp-1">
          {product.product_name}
        </h3>
        
        <p className="text-gray-500 text-sm line-clamp-2 mb-4">
          {product.description}
        </p>
        
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-xl font-bold text-emerald-600">
              {formatCurrency(product.price)}
            </span>
            {product.compare_price > product.price && (
              <span className="text-sm text-gray-400 line-through ml-2">
                {formatCurrency(product.compare_price)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <TbStarFilled className="text-amber-400" />
            <span className="text-sm text-gray-600">4.8</span>
          </div>
        </div>
        
        <button 
          onClick={onViewDetails}
          disabled={isOutOfStock}
          className={`w-full py-2.5 rounded-lg font-medium ${
            isOutOfStock
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-emerald-600 text-white hover:bg-emerald-700'
          }`}
        >
          {isOutOfStock ? 'Out of Stock' : 'View Details'}
        </button>
      </div>
    </div>
  );
};

const ProductListCard = ({ product, onViewDetails, isFavorite, toggleFavorite }: any) => {
  const { primaryImage, isOutOfStock, discount } = getProductMeta(product);
  
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex gap-4 items-center">
      <div className="relative w-32 h-32 rounded-lg bg-gray-50 overflow-hidden shrink-0">
        {primaryImage ? (
          <img 
            src={primaryImage.image_url} 
            alt={product.product_name} 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <FiPackage className="text-gray-300" size={32} />
          </div>
        )}
      </div>
      
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
            {product.category}
          </span>
        </div>
        
        <h3 className="font-bold text-gray-900 text-lg mb-2">
          {product.product_name}
        </h3>
        
        <p className="text-gray-500 text-sm line-clamp-2 mb-3">
          {product.description}
        </p>
        
        <div className="flex items-center gap-2">
          <TbStarFilled className="text-amber-400" />
          <TbStarFilled className="text-amber-400" />
          <TbStarFilled className="text-amber-400" />
          <TbStarFilled className="text-amber-400" />
          <TbStarFilled className="text-amber-400" />
          <span className="text-sm text-gray-400 ml-1">(128)</span>
        </div>
      </div>
      
      <div className="text-right min-w-[140px]">
        <div className="mb-4">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite();
            }}
            className={`p-2 rounded-full ${
              isFavorite 
                ? 'text-rose-500' 
                : 'text-gray-400 hover:text-rose-500'
            }`}
          >
            <FiHeart className={isFavorite ? 'fill-current' : ''} />
          </button>
        </div>
        
        <div className="mb-4">
          <p className="text-2xl font-bold text-emerald-600">
            {formatCurrency(product.price)}
          </p>
          {product.compare_price > product.price && (
            <p className="text-sm text-gray-400 line-through">
              {formatCurrency(product.compare_price)}
            </p>
          )}
        </div>
        
        <button 
          onClick={onViewDetails}
          disabled={isOutOfStock}
          className={`px-5 py-2.5 rounded-lg font-medium ${
            isOutOfStock
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-emerald-600 text-white hover:bg-emerald-700'
          }`}
        >
          {isOutOfStock ? 'Sold Out' : 'View Details'}
        </button>
      </div>
    </div>
  );
};