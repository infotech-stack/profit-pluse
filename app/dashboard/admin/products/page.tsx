//app/dashboard/admin/products/page.tsx

'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  FiPackage, 
  FiPlus, 
  FiEdit, 
  FiSearch,
  FiTrash2,
  FiRefreshCw,
  FiChevronRight,
  FiLayers,
  FiBarChart2,
  FiAlertTriangle
} from 'react-icons/fi';
// NOTE: Assuming this path is correct for your local setup
import { useProducts } from '@/src/hooks/useProducts'; 
import ConfirmModal from '@/app/components/common/confirmModal'; // Assuming you have this
import { FilterSelect } from '@/app/components/common/filterSelect';
import { StatusBadge } from '@/app/components/common/statusBadge';
import {
  PRODUCT_STATUS_OPTIONS,
  STATS_CARD_CONFIG,
  TABLE_HEADERS,
} from '@/src/lib/constants/productConstants';
import {
  getProductImage,
  getStockStatus,
  filterProducts,
  extractUniqueCategories
} from '@/src/lib/utils/productUtils';
import { LoadingState } from '@/app/components/common/loadingState';
import { StatsCard } from '@/app/components/common/statsCard';
import { SearchInput } from '@/app/components/common/searchInput';
import { Table, TableCell, TableRow } from '@/app/components/common/table';
import { Product } from '@/src/types/products';
import Modal from '@/app/components/common/modal';
import AddProduct from './add/page'; // Assuming AddProduct is the component for the modal content
import { Search } from 'lucide-react';

// *************************************************************************
// NOTE: The implementation of FilterSelect, StatusBadge, StatsCard, SearchInput, 
// Table, TableRow, TableCell, LoadingState, ConfirmModal, and Modal
// components are assumed to be professional and located in `app/components/common/`.
// The provided code focuses on the ProductsPage component's layout and styling.
// *************************************************************************

export default function ProductsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const {
    products,
    loading,
    error,
    refreshing,
    fetchProducts,
    handleDelete,
    stats
  } = useProducts();

  const categories = useMemo(() => extractUniqueCategories(products), [products]);
  
  const filteredProducts = useMemo(() => 
    filterProducts(products, searchTerm, statusFilter, categoryFilter),
    [products, searchTerm, statusFilter, categoryFilter]
  );

  const handleRefresh = () => {
    fetchProducts();
  };

  const handleEditClick = (product: Product) => {
    setSelectedProduct(product);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (product: Product) => {
    setSelectedProduct(product);
    setIsDeleteModalOpen(true);
  };

  const handleEditSuccess = () => {
    setIsEditModalOpen(false);
    setSelectedProduct(null);
    fetchProducts();
  };

  const handleConfirmDelete = async () => {
    if (!selectedProduct) return;
    
    setIsDeleting(true);
    try {
      // API call to delete the product
      await handleDelete(selectedProduct.id); 
      setIsDeleteModalOpen(false);
      setSelectedProduct(null);
    } catch (err) {
      console.error('Failed to delete product:', err);
      // NOTE: Consider adding a toast/notification for error
      alert('Failed to delete product');
    } finally {
      setIsDeleting(false);
    }
  };

  const categoryOptions = useMemo(() => {
    const uniqueCategories = [...new Set(categories)]; // Ensure unique values
    
    // Filter out any category that might have the value 'all' to prevent duplicates
    const filteredCategories = uniqueCategories.filter(category => 
      category.toLowerCase() !== 'all'
    );
    
    return [
      { value: 'all', label: 'All Categories' },
      ...filteredCategories.map(category => ({
        value: category.toLowerCase().replace(/\s+/g, '-'), // Convert to URL-friendly format
        label: category
      }))
    ];
  }, [categories]);

  // --- LOADING / ERROR STATES (Refined) ---
  if (loading) {
    // NOTE: Changed to use a simple div with minimal styling to let the parent layout handle background
    return (
        <div className="p-8">
            <LoadingState message="Loading product catalog and inventory data..." />
        </div>
    );
  }

  if (error) {
    return (
      <div className="bg-slate-50/30 flex items-center justify-center p-4">
        <div className="text-center max-w-md mx-auto bg-white rounded-xl p-8 shadow-xl border border-rose-200">
          <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-300">
            <FiAlertTriangle className="text-rose-600 text-3xl" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Data Loading Failed</h3>
          <p className="text-slate-500 mb-6">There was an issue fetching the product data. Please check your connection or try refreshing.</p>
          <button
            onClick={handleRefresh}
            className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors duration-200 font-semibold shadow-md shadow-emerald-500/30"
          >
            <FiRefreshCw className={`inline-block mr-2 text-lg ${refreshing ? 'animate-spin' : ''}`} />
            Try Again
          </button>
        </div>
      </div>
    );
  }
  // --- END LOADING / ERROR STATES ---
  
  return (
    <div className="min-h-screen">
      {/* Header Section */}
      <div className="mb-8 border-b border-slate-200 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Product Catalog</h1>
            <p className="text-slate-500 mt-1 font-medium">Manage your product catalog, categories, and inventory in one place.</p>
          </div>
          {/* Action Buttons Group */}
          <div className="flex gap-3 mt-4 sm:mt-0">
            <button 
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 border border-slate-300 text-slate-700 px-4 py-2.5 rounded-xl hover:bg-slate-100 transition-colors disabled:opacity-50 font-semibold shadow-sm"
            >
              <FiRefreshCw className={`text-lg ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          
            <Link 
              href="/dashboard/admin/products/add"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl transition-colors font-semibold shadow-lg shadow-emerald-500/30"
            >
              <FiPlus className="text-lg" />
              <span>Add Product</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4  gap-6 mb-10">
        {/* NOTE: StatsCard implementation assumed to be professional/styled with gradient/shadow */}
        {STATS_CARD_CONFIG.map((config) => {
          const value = config.id === 'totalValue' 
            ? `${stats[config.id].toLocaleString()}`
            : stats[config.id].toString();
          
          return (
            <StatsCard
              key={config.id}
              title={config.title}
              icon={config.icon}
              colors={config.colors}
              value={value}
              loading={refreshing}
            />
          );
        })}
      </div>

      {/* Products Table Section - Elevated Card */}
    <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">

      {/* ================= HEADER ================= */}
      <div className="px-4 sm:px-6 py-5 border-b border-slate-100 bg-slate-50/40">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Product Inventory
            </h2>
            <p className="text-sm text-slate-500 mt-1 font-medium">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {filteredProducts.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-700">
                {products.length}
              </span>{" "}
              products
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <SearchInput
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search by name or SKU..."
              icon={Search}
              className="w-full sm:w-64"
            />

            <div className="flex gap-2 w-full sm:w-auto">
              <FilterSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={PRODUCT_STATUS_OPTIONS}
                className="w-full sm:w-40"
              />
              <FilterSelect
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={categoryOptions}
                className="w-full sm:w-48"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP TABLE ================= */}
      <div className="hidden lg:block overflow-x-auto">
        <Table headers={TABLE_HEADERS}>
          {filteredProducts.map((product) => {
            const productImage = getProductImage(product);
            const stockStatus = getStockStatus(product.stock_quantity);

            return (
              <TableRow key={product.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden shadow-sm ring-1 ring-slate-200">
                      {productImage ? (
                        <img
                          src={productImage}
                          alt={product.product_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FiPackage className="w-5 h-5 text-slate-400 mx-auto mt-3" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {product.product_name}
                      </p>
                      <p className="text-sm text-slate-500">
                        {product.category}
                      </p>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <span className="font-mono text-xs bg-slate-100 px-3 py-1 rounded-full text-slate-700">
                    {product.sku}
                  </span>
                </TableCell>

                <TableCell>
                  <span className="font-bold text-slate-600">
                    ₹{product.price.toFixed(2)}
                  </span>
                </TableCell>

                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${stockStatus.color}`} />
                    <span className={`text-sm font-medium ${stockStatus.textColor}`}>
                      {product.stock_quantity} units
                    </span>
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex gap-2">
                    <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold border border-amber-200">
                      CV: {product.commission_value || 0}
                    </span>
                    <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold border border-blue-200">
                      BV: {product.business_value || 0}
                    </span>
                  </div>
                </TableCell>

                <TableCell>
                  <StatusBadge status={product.product_status} />
                </TableCell>

                <TableCell>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleEditClick(product)}
                      className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                    >
                      <FiEdit />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(product)}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </Table>
      </div>

      {/* ================= MOBILE / TABLET CARD VIEW ================= */}
      <div className="lg:hidden px-3 py-4 space-y-4 bg-slate-50">
        {filteredProducts.map((product) => {
          const productImage = getProductImage(product);
          const stockStatus = getStockStatus(product.stock_quantity);

          return (
            <div
              key={product.id}
              className="bg-white rounded-2xl p-4 shadow-sm ring-1 ring-slate-100 space-y-3"
            >
              <div className="flex gap-3">
                <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shadow-sm ring-1 ring-slate-200">
                  {productImage ? (
                    <img
                      src={productImage}
                      alt={product.product_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FiPackage className="w-6 h-6 text-slate-400 mx-auto mt-4" />
                  )}
                </div>

                <div className="flex-1">
                  <p className="font-semibold text-slate-900">
                    {product.product_name}
                  </p>
                  <p className="text-sm text-slate-500">
                    {product.category}
                  </p>
                  <p className="text-xs font-mono text-slate-400 mt-1">
                    {product.sku}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-slate-400">Price</p>
                  <p className="font-bold text-emerald-600">
                    ${product.price.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Stock</p>
                  <p className={`font-semibold ${stockStatus.textColor}`}>
                    {product.stock_quantity} units
                  </p>
                </div>
              </div>

              <div className="flex gap-2 flex-wrap">
                <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold border border-amber-200">
                  CV: {product.commission_value || 0}
                </span>
                <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold border border-blue-200">
                  BV: {product.business_value || 0}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <StatusBadge status={product.product_status} />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditClick(product)}
                    className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                  >
                    <FiEdit />
                  </button>
                  <button
                    onClick={() => handleDeleteClick(product)}
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ================= EMPTY STATE ================= */}
      {filteredProducts.length === 0 && (
        <div className="text-center py-16 bg-slate-50">
          <FiBarChart2 className="mx-auto text-4xl text-slate-400 mb-4" />
          <h3 className="text-xl font-bold text-slate-800">
            {products.length === 0
              ? "No Products Yet"
              : "No Matching Products"}
          </h3>
        </div>
      )}
    </div>

      {/* Edit Modal (Keep the original logic) */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedProduct(null);
        }}
        title="Edit Product"
        subtitle="Update product information"
        size="xl"
      >
        {selectedProduct && (
          <AddProduct
            mode="edit"
            productToEdit={selectedProduct}
            onSuccess={handleEditSuccess}
            isModal={true}
          />
        )}
      </Modal>

      {/* Delete Confirmation Modal (Keep the original logic) */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setSelectedProduct(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Product"
        description={
          selectedProduct 
            ? `Are you sure you want to delete "${selectedProduct.product_name}"? This action cannot be undone and all associated data will be permanently removed.`
            : ''
        }
        type="delete"
        confirmText="Yes, Delete Product"
        cancelText="Cancel"
        isLoading={isDeleting}
      />
    </div>
  );
}