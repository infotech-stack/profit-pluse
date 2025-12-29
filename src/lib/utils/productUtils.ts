// /src/lib/utils/productUtils.ts
import { Product } from '@/src/types/products';
import { STOCK_STATUS_CONFIG } from '../constants/productConstants';

export function getProductImage(product: Product) {
  const primaryImage = product.product_images?.find(img => img.is_primary);
  const firstImage = product.product_images?.[0];
  return primaryImage?.image_url || firstImage?.image_url || null;
}

export function getStockStatus(stock: number) {
  if (stock === 0) return STOCK_STATUS_CONFIG.outOfStock;
  if (stock < 10) return STOCK_STATUS_CONFIG.lowStock;
  return STOCK_STATUS_CONFIG.inStock;
}

export function filterProducts(
  products: Product[],
  searchTerm: string,
  statusFilter: string,
  categoryFilter: string
): Product[] {
  return products.filter(product => {
    const matchesSearch = 
      product.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || product.product_status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
    
    return matchesSearch && matchesStatus && matchesCategory;
  });
}

export function extractUniqueCategories(products: Product[]): string[] {
  return ['all', ...new Set(products.map(p => p.category).filter(Boolean))];
}