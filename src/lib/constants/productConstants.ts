//src/lib/constants/ProductConstants.ts

import { FaIndianRupeeSign } from "react-icons/fa6";
import { FiShoppingBag, FiEye, FiPackage } from "react-icons/fi";

export const PRODUCT_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
] as const;

//product status
export const PRODUCT_STATUS_CONFIG = {
  active: {
    label: 'Active',
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  inactive: {
    label: 'Inactive',
    color: 'bg-rose-50 text-rose-700 border-rose-200'
  }
} as const;

//status config
export const STOCK_STATUS_CONFIG = {
  outOfStock: {
    color: 'bg-rose-400',
    textColor: 'text-rose-700',
    label: 'Out of Stock'
  },
  lowStock: {
    color: 'bg-amber-400',
    textColor: 'text-amber-700',
    label: 'Low Stock'
  },
  inStock: {
    color: 'bg-emerald-400',
    textColor: 'text-emerald-700',
    label: 'In Stock'
  }
} as const;

//stats cards
export const STATS_CARD_CONFIG = [
  {
    id: 'total',
    title: 'Total Products',
    icon: FiShoppingBag,
    colors: {
      iconBg: 'bg-gradient-to-br from-blue-500 to-blue-600',
      icon: 'text-white'
    }
  },
  {
    id: 'active',
    title: 'Active Products',
    icon: FiEye,
    colors: {
      iconBg: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
      icon: 'text-white'
    }
  },
  {
    id: 'outOfStock',
    title: 'Out of Stock',
    icon: FiPackage,
    colors: {
      iconBg: 'bg-gradient-to-br from-amber-500 to-amber-600',
      icon: 'text-white'
    }
  },
  {
    id: 'totalValue',
    title: 'Inventory Value',
    icon: FaIndianRupeeSign,
    colors: {
      iconBg: 'bg-gradient-to-br from-slate-500 to-slate-600',
      icon: 'text-white'
    }
  }
] as const;


//table headers
export const TABLE_HEADERS = [
  { key: 'product', label: 'Product', className: 'min-w-[250px]' },
  { key: 'sku', label: 'SKU', className: 'min-w-[120px]' },
  { key: 'price', label: 'Price', className: 'min-w-[100px]' },
  { key: 'stock', label: 'Stock', className: 'min-w-[120px]' },
  { key: 'commission', label: 'CV/BV', className: 'min-w-[120px]' },
  { key: 'status', label: 'Status', className: 'min-w-[100px]' },
  { key: 'actions', label: 'Actions', className: 'min-w-[150px]' },
] as const;