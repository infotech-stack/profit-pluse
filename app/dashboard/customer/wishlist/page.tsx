//app/dashboard/customer/wishlist/page.tsx

'use client';

import ProductView from '@/app/components/shared-productsView';
import { useState, useEffect } from 'react';
import {
  FiHeart, FiPackage, FiSearch, FiChevronLeft, FiChevronRight, 
  FiGrid, FiList, FiFilter, FiX, FiEye, FiSliders, FiTrash2
} from 'react-icons/fi';
import {
  TbCategoryFilled, TbCoin, TbShieldCheck, TbStarFilled, TbArrowRight, 
  TbFlower, TbSortAscending
} from 'react-icons/tb';
import { IoSparkles, IoDiamond, IoLeaf } from 'react-icons/io5';
import { MdOutlineVerified } from 'react-icons/md';
import { GiJewelCrown } from 'react-icons/gi';
import { RiPriceTag3Line } from 'react-icons/ri';
import React from 'react';

// --- Types ---
interface Product {
  id: string; product_name: string; sku: string; category: string; description: string;
  tags: string[]; price: number; compare_price: number; stock_quantity: number;
  product_images: { id: string; image_url: string; is_primary: boolean; }[];
  created_at: string;
}
interface Category { id: string; name: string; count: number; icon: React.ReactNode; color: string; }

// --- Local Storage Keys ---
const FAVORITES_KEY = 'user_favorites';

// --- Helpers ---
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
};

const getProductMeta = (product: Product) => {
  const primaryImage = product.product_images?.find(img => img.is_primary) || product.product_images?.[0];
  const isOutOfStock = product.stock_quantity === 0;
  const discount = product.compare_price > product.price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : 0;
  return { primaryImage, isOutOfStock, discount };
};

// Get favorites from localStorage
const getFavorites = (): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const favorites = localStorage.getItem(FAVORITES_KEY);
    return favorites ? JSON.parse(favorites) : [];
  } catch (error) {
    console.error('Error reading favorites from localStorage:', error);
    return [];
  }
};

// Save favorites to localStorage
const saveFavorites = (favorites: string[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch (error) {
    console.error('Error saving favorites to localStorage:', error);
  }
};

const CATEGORY_STYLES: Record<string, { icon: React.ReactNode }> = {
  'Nutrition': { icon: <IoLeaf className="w-5 h-5" /> },
  'Beauty & Skincare': { icon: <IoDiamond className="w-5 h-5" /> },
  'Health': { icon: <TbShieldCheck className="w-5 h-5" /> },
  'Fashion': { icon: <GiJewelCrown className="w-5 h-5" /> },
  'Home & Garden': { icon: <TbFlower className="w-5 h-5" /> },
  'default': { icon: <FiPackage className="w-5 h-5" /> }
};

export default function WishlistPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  
  const [filters, setFilters] = useState({
    category: 'all', search: '', minPrice: '', maxPrice: '', sortBy: 'newest'
  });

  // Initialize favorites from localStorage
  useEffect(() => {
    const favs = getFavorites();
    setFavorites(favs);
    fetchProducts(favs);
  }, []);

  const fetchProducts = async (favIds: string[]) => {
    try {
      setLoading(true);
      const res = await fetch('/api/user/products');
      const data = await res.json();
      if (data.success && data.products) {
        const allProducts = data.products;
        // Filter only favorited products
        const favoritedProducts = allProducts.filter((p: Product) => favIds.includes(p.id));
        setProducts(favoritedProducts);
        
        // Update categories count based on favorited products
        const catMap = new Map<string, number>();
        favoritedProducts.forEach((p: Product) => p.category && catMap.set(p.category, (catMap.get(p.category) || 0) + 1));
        setCategories(Array.from(catMap.entries()).map(([name, count]) => ({
          id: name.toLowerCase().replace(/ /g, '-'), name, count,
          ...(CATEGORY_STYLES[name] || CATEGORY_STYLES.default), color: 'slate'
        })));
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  useEffect(() => { 
    filterProducts(); 
    setCurrentPage(1); 
  }, [filters, products]);

  const filterProducts = () => {
    let filtered = products.filter(p => {
      const matchCat = filters.category === 'all' || p.category.toLowerCase() === filters.category.toLowerCase();
      const s = filters.search.toLowerCase();
      const matchSearch = !s || p.product_name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s) || p.tags?.some(t => t.toLowerCase().includes(s));
      const matchMin = !filters.minPrice || p.price >= parseFloat(filters.minPrice);
      const matchMax = !filters.maxPrice || p.price <= parseFloat(filters.maxPrice);
      return matchCat && matchSearch && matchMin && matchMax;
    });

    if (filters.sortBy === 'price-low') filtered.sort((a, b) => a.price - b.price);
    else if (filters.sortBy === 'price-high') filtered.sort((a, b) => b.price - a.price);
    else if (filters.sortBy === 'newest') filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    setFilteredProducts(filtered);
  };

  const updateFilter = (k: string, v: string) => setFilters(p => ({ ...p, [k]: v }));
  
  // Remove from favorites
  const removeFromFavorites = (productId: string) => {
    const newFavorites = favorites.filter(id => id !== productId);
    setFavorites(newFavorites);
    saveFavorites(newFavorites);
    
    // Update products list
    setProducts(prev => prev.filter(p => p.id !== productId));
  };

  // Clear all favorites
  const clearAllFavorites = () => {
    if (window.confirm('Are you sure you want to remove all items from your wishlist?')) {
      setFavorites([]);
      saveFavorites([]);
      setProducts([]);
    }
  };
  
  // Pagination
  const productsPerPage = 6;
  const currentProducts = filteredProducts.slice((currentPage - 1) * productsPerPage, currentPage * productsPerPage);
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="min-h-screen shadow mt-5 bg-white">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30 ">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
             
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My <span className='text-emerald-600'>Wishlist</span></h1>
                <div className="flex items-center gap-3 text-sm text-slate-500 mt-0.5">
                  <span className="flex items-center gap-1.5"><MdOutlineVerified className="text-emerald-500 w-4 h-4" /> Saved Items</span>
                  <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                  <span className="flex items-center gap-1.5"><IoSparkles className="text-amber-500 w-4 h-4" /> {favorites.length} Products</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
               <div className="relative group flex-1 md:w-80">
                <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-rose-600 transition-colors" size={19} />
                <input 
                  type="text" placeholder="Search in wishlist..." 
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  value={filters.search} onChange={(e) => updateFilter('search', e.target.value)}
                />
              </div>
              <div className="flex items-center bg-slate-100 rounded-lg p-1.5 border border-slate-200">
                {[ { m: 'grid', i: <FiGrid size={20} /> }, { m: 'list', i: <FiList size={20} /> } ].map(v => (
                  <button key={v.m} onClick={() => setViewMode(v.m as any)} className={`p-2.5 rounded-md transition-all ${viewMode === v.m ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>{v.i}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Stats Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-sm">
                <p className="text-sm text-slate-500">Total Items</p>
                <p className="text-2xl font-bold text-slate-900">{favorites.length}</p>
              </div>
              <div className="px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-sm">
                <p className="text-sm text-slate-500">Filtered</p>
                <p className="text-2xl font-bold text-rose-600">{filteredProducts.length}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {favorites.length > 0 && (
                <button 
                  onClick={clearAllFavorites}
                  className="flex items-center gap-2 px-4 py-2.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-sm font-bold hover:bg-rose-100 transition-all hover:shadow-sm"
                >
                  <FiTrash2 className="w-4 h-4" /> Clear All
                </button>
              )}
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className="lg:hidden flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-all"
              >
                <FiFilter className="w-4 h-4" /> Filters
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar */}
            <div className={`lg:w-64 space-y-5 ${showFilters ? 'block' : 'hidden lg:block'}`}>
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                  <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
                    <FiSliders className="w-4 h-4 text-slate-500" /> Filters
                  </div>
                  <button onClick={() => setFilters({ category: 'all', search: '', minPrice: '', maxPrice: '', sortBy: 'newest' })} className="text-sm text-slate-500 hover:text-rose-600 font-medium px-2 py-1 hover:bg-rose-50 rounded transition-colors">Reset</button>
                </div>
                
                <div className="p-4 space-y-6">
                  {/* Categories */}
                  <div>
                    <h4 className="font-semibold text-sm text-slate-500 uppercase tracking-wider mb-3">Categories</h4>
                    <div className="space-y-1">
                      <CategoryBtn active={filters.category === 'all'} onClick={() => updateFilter('category', 'all')} icon={<FiHeart />} label="All Favorites" count={products.length} />
                      {categories.map(cat => (
                        <CategoryBtn key={cat.id} active={filters.category === cat.name} onClick={() => updateFilter('category', cat.name)} icon={cat.icon} label={cat.name} count={cat.count} />
                      ))}
                    </div>
                  </div>
                  {/* Sorting */}
                  <div>
                    <h4 className="font-semibold text-sm text-slate-500 uppercase tracking-wider mb-3">Sort Order</h4>
                    <div className="space-y-1">
                      {[
                        { v: 'newest', l: 'Newest First', i: <IoSparkles /> },
                        { v: 'price-low', l: 'Price: Low to High', i: <TbCoin /> },
                        { v: 'price-high', l: 'Price: High to Low', i: <RiPriceTag3Line /> }
                      ].map(opt => (
                        <button key={opt.v} onClick={() => updateFilter('sortBy', opt.v)} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-all ${filters.sortBy === opt.v ? 'bg-rose-50 text-rose-700 font-medium border border-rose-200' : 'text-slate-600 hover:bg-slate-50 border border-transparent'}`}>
                          <div className={filters.sortBy === opt.v ? 'text-rose-600' : 'text-slate-400'}>
                            {React.cloneElement(opt.i as React.ReactElement<{ className?: string }>, { className: 'w-4 h-4' })}
                          </div>
                          {opt.l}
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* Price */}
                  <div>
                    <h4 className="font-semibold text-sm text-slate-500 uppercase tracking-wider mb-3">Price Range (₹)</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {['minPrice', 'maxPrice'].map((f, i) => (
                        <input key={f} type="number" placeholder={i === 0 ? "Min" : "Max"} className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-1 focus:ring-rose-500/50 focus:border-rose-500 outline-none transition-all" 
                          value={filters[f as keyof typeof filters]} onChange={(e) => updateFilter(f, e.target.value)} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Info Card */}
              <div className="bg-linear-to-br from-rose-600 to-pink-600 rounded-xl p-5 text-white shadow-lg relative overflow-hidden">
                <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/20 rounded-full blur-xl"></div>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-linear-to-r from-amber-400 to-white"></div>
                <div className="flex items-center gap-3 mb-3 relative">
                  <div className="p-2 bg-white/20 rounded-lg"><FiHeart className="w-5 h-5 text-white" /></div>
                  <div><h3 className="font-bold text-base">Wishlist Tips</h3><p className="text-xs text-white/80">Make the most of it</p></div>
                </div>
                <div className="space-y-2 relative pt-3 border-t border-white/20">
                  {['Price drop alerts', 'Share with friends', 'Quick purchase'].map(t => (
                    <div key={t} className="flex items-center gap-2 text-sm text-white/90"><TbArrowRight className="text-white w-4 h-4" /><span>{t}</span></div>
                  ))}
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1">
              {/* Active Filters Bar */}
              {(Object.values(filters).some(v => v !== 'all' && v !== 'newest' && v !== '') || filteredProducts.length > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                   <p className="text-slate-500 text-sm">Showing <span className="font-bold text-slate-900">{filteredProducts.length}</span> of {favorites.length} saved items</p>
                   <div className="flex flex-wrap gap-2">
                      {Object.entries(filters).map(([key, value]) => {
                        if (!value || value === 'all' || value === 'newest' || key === 'search') return null;
                        return (
                          <div key={key} className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-full text-sm shadow-sm">
                            <span className="text-slate-400 text-xs uppercase font-bold">{key === 'minPrice' || key === 'maxPrice' ? (key === 'minPrice' ? 'Min' : 'Max') : `${key}:`}</span><span className="font-medium text-slate-800">{value}</span>
                            <button onClick={() => updateFilter(key, key === 'sortBy' ? 'newest' : 'all')} className="ml-1 hover:text-rose-500 transition-colors"><FiX size={14} /></button>
                          </div>
                        );
                      })}
                   </div>
                </div>
              )}

              {currentProducts.length > 0 ? (
                <>
                  <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-4"}>
                    {currentProducts.map(product => (
                      viewMode === 'grid' 
                        ? <WishlistProductCard 
                            key={product.id} 
                            product={product} 
                            onViewDetails={() => setSelectedId(product.id)}
                            onRemove={() => removeFromFavorites(product.id)}
                          />
                        : <WishlistProductListCard 
                            key={product.id} 
                            product={product} 
                            onViewDetails={() => setSelectedId(product.id)}
                            onRemove={() => removeFromFavorites(product.id)}
                          />
                    ))}
                  </div>
                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                       <div className="text-slate-500 text-sm">Page <span className="font-medium text-slate-900">{currentPage}</span> of {totalPages}</div>
                       <div className="flex items-center gap-2">
                         <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="flex items-center gap-1 px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-all"><FiChevronLeft className="w-4 h-4"/> Prev</button>
                         <div className="flex items-center gap-1">
                           {[...Array(totalPages)].map((_, i) => (
                             (totalPages <= 7 || Math.abs(currentPage - (i + 1)) <= 1 || i === 0 || i === totalPages - 1) ? (
                              <button key={i} onClick={() => setCurrentPage(i + 1)} className={`w-9 h-9 rounded-lg text-sm font-medium transition-all ${currentPage === i + 1 ? 'bg-rose-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}>{i + 1}</button>
                             ) : (i === 1 || i === totalPages - 2) ? <span key={i} className="text-slate-300 text-sm px-1">...</span> : null
                           ))}
                         </div>
                         <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="flex items-center gap-1 px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-all">Next <FiChevronRight className="w-4 h-4" /></button>
                       </div>
                    </div>
                  )}
                </>
              ) : (
                <EmptyWishlist 
                  clearFilters={() => setFilters({ category: 'all', search: '', minPrice: '', maxPrice: '', sortBy: 'newest' })}
                  hasProducts={favorites.length > 0}
                />
              )}
            </div>
          </div>
        </div>
      </div>
      {selectedId && <ProductView productId={selectedId} mode="modal" onClose={() => setSelectedId(null)} referralId={null} />}
    </div>
  );
}

// --- Sub Components ---

const LoadingSkeleton = () => (
  <div className="min-h-screen bg-linear-to-b from-rose-50 to-slate-50">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="animate-pulse space-y-8">
        <div className="flex justify-between items-center mb-8">
          <div className="h-10 bg-slate-200 rounded-lg w-56" />
          <div className="h-10 bg-slate-200 rounded-lg w-40" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="h-48 bg-slate-200" /><div className="p-5"><div className="h-5 bg-slate-200 rounded w-3/4 mb-3" /><div className="h-4 bg-slate-200 rounded w-1/2 mb-4" /><div className="h-10 bg-slate-200 rounded-lg" /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const EmptyWishlist = ({ clearFilters, hasProducts }: any) => (
  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-16 text-center">
    <div className="w-28 h-28 mx-auto mb-5 bg-linear-to-br from-rose-50 to-pink-50 rounded-full flex items-center justify-center border border-rose-100">
      <FiHeart className="text-5xl text-rose-300" />
    </div>
    <h3 className="text-xl font-bold text-slate-800 mb-2">
      {hasProducts ? 'No Matching Favorites' : 'Your Wishlist is Empty'}
    </h3>
    <p className="text-slate-500 mb-8 text-base">
      {hasProducts 
        ? 'Try adjusting your filters to see your saved items.'
        : 'Start adding products to your wishlist from the store!'}
    </p>
    <div className="flex gap-3 justify-center">
      {hasProducts ? (
        <button onClick={clearFilters} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-800 transition-all">
          Reset Filters
        </button>
      ) : (
        <a href="/dashboard/customer/products" className="bg-linear-to-r from-rose-600 to-pink-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:shadow-lg transition-all">
          Browse Products
        </a>
      )}
    </div>
  </div>
);

const CategoryBtn = ({ active, onClick, icon, label, count }: any) => (
  <button onClick={onClick} className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition-all duration-200 ${active ? 'bg-rose-50 text-rose-700 font-bold border border-rose-200' : 'text-slate-600 hover:bg-slate-50 border border-transparent'}`}>
    <span className="flex items-center gap-3"><div className={`p-1.5 rounded-md transition-colors ${active ? 'bg-rose-100 text-rose-600' : 'text-slate-400'}`}>{React.cloneElement(icon as React.ReactElement<{ className?: string }>, { className: "w-4 h-4" })}</div><span className="truncate">{label}</span></span>
    <span className={`px-2 py-0.5 rounded-full text-[11px] ${active ? 'bg-white text-rose-700' : 'bg-slate-100 text-slate-500'}`}>{count}</span>
  </button>
);

const WishlistProductCard = ({ product, onViewDetails, onRemove }: any) => {
  const { primaryImage, isOutOfStock, discount } = getProductMeta(product);
  return (
    <div className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 hover:border-rose-200 transition-all duration-300 flex flex-col h-full relative">
      {/* Remove Button */}
      <button 
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="absolute top-3 left-3 z-10 p-2.5 bg-white text-rose-500 rounded-full shadow-md hover:bg-rose-50 hover:shadow-lg transition-all"
      >
        <FiTrash2 className="w-4 h-4" />
      </button>
      
      {/* Favorite Badge */}
      <div className="absolute top-3 right-3 z-10 bg-linear-to-r from-rose-500 to-pink-500 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
        <FiHeart className="w-3 h-3 inline mr-1" /> Saved
      </div>

      {/* Image Area */}
      <div className="relative aspect-4/3 bg-slate-50 overflow-hidden">
        {primaryImage ? <img src={primaryImage.image_url} alt={product.product_name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" /> : <div className="w-full h-full flex items-center justify-center"><FiPackage size={44} className="text-slate-200" /></div>}
        
        {discount > 0 && <div className="absolute bottom-3 left-3 bg-emerald-500 text-white text-xs font-bold px-2.5 py-1 rounded shadow-sm">{discount}% OFF</div>}
        {isOutOfStock && <div className="absolute bottom-3 right-3 bg-slate-800 text-white text-xs font-bold px-2.5 py-1 rounded backdrop-blur-sm">Sold Out</div>}
        
        <div className="absolute bottom-0 left-0 right-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
          <button onClick={onViewDetails} className="w-full bg-slate-900/95 backdrop-blur-sm text-white py-3 text-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-900 transition-all"><FiEye className="w-4 h-4" /> Quick View</button>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-4 flex flex-col flex-1">
        <div className="mb-2">
          <div className="flex items-center gap-2 mb-2"><span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200 uppercase tracking-wider">{product.category}</span></div>
          <h3 className="font-bold text-slate-800 text-base mb-1.5 group-hover:text-rose-700 transition-colors line-clamp-1">{product.product_name}</h3>
          <p className="text-slate-500 text-sm line-clamp-2 mb-4">{product.description}</p>
        </div>

        <div className="mt-auto">
          <div className="flex items-baseline justify-between mb-3">
            <div><span className="text-xl font-bold text-emerald-600">{formatCurrency(product.price)}</span>{product.compare_price > product.price && <span className="text-sm text-slate-400 line-through ml-2">{formatCurrency(product.compare_price)}</span>}</div>
            <div className="flex items-center gap-1"><TbStarFilled className="w-4 h-4 text-amber-400" /><span className="text-sm text-slate-600 font-medium">4.8</span></div>
          </div>
          
          <button onClick={onViewDetails} disabled={isOutOfStock} className={`group/btn w-full py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all duration-300 ${isOutOfStock ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-linear-to-r from-rose-600 to-pink-600 text-white hover:shadow-lg shadow-sm'}`}>
            <span>{isOutOfStock ? 'Out of Stock' : 'View Details'}</span>{!isOutOfStock && <TbArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />}
          </button>
        </div>
      </div>
    </div>
  );
};

const WishlistProductListCard = ({ product, onViewDetails, onRemove }: any) => {
  const { primaryImage, isOutOfStock, discount } = getProductMeta(product);
  return (
    <div className="group bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md hover:border-rose-200 transition-all duration-300 flex flex-col md:flex-row gap-5 items-center relative">
      {/* Remove Button */}
      <button 
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="absolute top-4 left-4 p-2.5 bg-white text-rose-500 rounded-lg shadow-sm hover:bg-rose-50 hover:shadow-md transition-all z-10"
      >
        <FiTrash2 className="w-4 h-4" />
      </button>
      
      {/* Favorite Badge */}
      {/* <div className="absolute top-4 mb-2 right-4 bg-linear-to-r from-rose-500 to-pink-500 text-white text-xs font-bold px-2.5 py-0.5 rounded-full shadow-sm">
        <FiHeart className="w-3 h-3 inline mr-1 " /> Saveds
      </div> */}

      <div className="relative w-full md:w-36 h-36 rounded-lg bg-slate-50 overflow-hidden shrink-0 border border-slate-100">
        {primaryImage ? <img src={primaryImage.image_url} alt={product.product_name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><FiPackage className="w-10 h-10 text-slate-300" /></div>}
        {discount > 0 && <div className="absolute bottom-2 left-2 bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded">-{discount}%</div>}
      </div>
      
      <div className="flex-1 text-center md:text-left">
        <div className="flex flex-wrap justify-center md:justify-start items-center gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 uppercase">{product.category}</span>
            <span className="text-xs font-mono text-slate-400">#{product.sku}</span>
        </div>
        <h3 className="font-bold text-slate-800 text-lg mb-1.5">{product.product_name}</h3>
        <p className="text-slate-500 text-sm line-clamp-2 max-w-2xl mb-3">{product.description}</p>
        <div className="flex items-center gap-1 justify-center md:justify-start">
             {[...Array(5)].map((_, i) => <TbStarFilled key={i} className="w-4 h-4 text-amber-400" />)}<span className="text-sm text-slate-400 ml-1.5">(128)</span>
        </div>
      </div>
      
      <div className="flex flex-col items-center md:items-end gap-3 min-w-[140px]">
        <div className="text-right">
          <p className="text-2xl font-bold text-emerald-600 leading-none">{formatCurrency(product.price)}</p>
          {product.compare_price > product.price && <p className="text-sm text-slate-400 line-through mt-0.5">{formatCurrency(product.compare_price)}</p>}
        </div>
        <div className="flex gap-2 w-full">
          <button onClick={onRemove} className="px-4 py-2.5 bg-rose-50 text-rose-700 text-sm font-bold rounded-lg hover:bg-rose-100 transition-all border border-rose-200">
            Remove
          </button>
          <button onClick={onViewDetails} disabled={isOutOfStock} className="flex-1 px-4 py-2.5 bg-linear-to-r from-rose-600 to-pink-600 text-white text-sm font-bold rounded-lg hover:shadow-lg transition-all shadow-sm disabled:bg-slate-200 disabled:text-slate-400">
            {isOutOfStock ? 'Sold Out' : 'View'}
          </button>
        </div>
      </div>
    </div>
  );
};