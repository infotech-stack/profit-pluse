export interface Product {
  id: string;
  product_name: string;
  sku: string;
  category: string;
  price: number;
  stock_quantity: number;
  product_status: 'active' | 'inactive' ;
  commission_value: number;
  business_value: number;
  description: string;
  weight_kg: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  cost: number;
  compare_price: number;
  low_stock_threshold: number;
  tags: string[];
  created_at: string;
  product_images: {
    id: string;
    image_url: string;
    is_primary: boolean;
    display_order: number;
  }[];
}

export interface ProductFormData {
  product_name: string;
  sku: string;
  description: string;
  price: number | '';
  compare_price: number | '';
  cost: number | '';
  stock_quantity: number | '';
  low_stock_threshold: number | '';
  category: string;
  product_status: 'active' | 'inactive';
  commission_value: number | '';
  business_value: number | '';
  weight_kg: number | '';
  length_cm: number | '';
  width_cm: number | '';
  height_cm: number | '';
  tags: string[];
}

export interface ValidationErrors {
  [key: string]: string;
}

export interface FieldState {
  state: 'default' | 'focused' | 'valid' | 'error';
  message?: string;
}