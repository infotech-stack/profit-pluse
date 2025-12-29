// src/types/orders.ts
export interface ProductDetails {
  name: string;
  sku: string;
  category: string;
  price: number;
}

export interface OrderItem {
  id: string;
  product_details: ProductDetails;
  quantity: number;
  total_price: number;
  unit_price: number;
}

export interface Order {
  driver_info: any;
  payment_method: any;
  shipping_address: any;
  address_info: any;
  id: string;
  order_number: string;
  created_at: string;
  status: 'confirmed' | 'pending' | 'shipped' | 'delivered' | 'cancelled' |'processing';
  total_amount: number;
  total_items: number;
  delivery_method?: 'courier' | 'own_driver' | null;
  user_info: {
    full_name: string;
    email: string;
    phone?: string;
  };
  order_items: OrderItem[];
}