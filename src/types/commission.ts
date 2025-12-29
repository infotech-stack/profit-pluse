// types/commission.ts
export interface CommissionSummary {
  totalPending: number;
  totalApproved: number;
  totalPaid: number;
  pendingPayoutCount: number;
  thisMonthPayout: number;
  lastMonthPayout: number;
  activeUsers: number;
  totalCommissionableVolume: number;
}

export interface CommissionBatch {
  id: string;
  calculationDate: Date;
  periodStart: Date;
  periodEnd: Date;
  totalPayout: number;
  status: 'calculated' | 'approved' | 'paid' | 'failed';
  userCount: number;
  commissionCount: number;
}

export interface CommissionRecord {
  id: string;
  userId: string;
  userName: string;
  userRank: string;
  fromUserId?: string;
  fromUserName?: string;
  commissionType: 'binary' | 'direct_sale' | 'fast_start' | 'rank_bonus' | 'direct';
  amount: number;
  calculationDate: Date;
  status: 'pending' | 'approved' | 'paid' | 'held' | 'cancelled';
  payoutDate?: Date;
  orderId?: string;
  description: string;
  leftVolume?: number;
  rightVolume?: number;
  pairingCount?: number;
  carryForward?: {
    left: number;
    right: number;
  };
  level?: number;
  created_at?: string | any;
}

export interface BinaryConfig {
  pairingRatio: string;
  pairingRate: number;
  calculationMethod: 'carry_up' | 'loss_carry_forward' | 'flush';
  capping: {
    enabled: boolean;
    dailyLimit?: number;
    weeklyLimit?: number;
    monthlyLimit?: number;
  };
  flushing: {
    enabled: boolean;
    schedule: 'daily' | 'weekly' | 'monthly';
  };
  commissionableProducts: string[];
  payoutFrequency: 'daily' | 'weekly' | 'bi_weekly' | 'monthly';
  realTimeCalculation: boolean;
}

export interface UserCommissionSummary {
  userId: string;
  userName: string;
  rank: string;
  totalEarned: number;
  thisMonthEarned: number;
  leftLegVolume: number;
  rightLegVolume: number;
  totalVolume: number;
  carryForward: {
    left: number;
    right: number;
  };
  lastPayoutDate?: Date;
}

export interface Member {
  // commissions(commissions: any): unknown;
  id: string;
  email: string;
  full_name?: string;
  phone?: string;
}

export interface ProductImage {
  image_url: string;
}

export interface Product {
  product_name: string;
  price: number;
  business_value: number;
  commission_value: number;
  product_images: ProductImage[];
}

export interface OrderItem {
  id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  business_value: number;
  commission_value: number;
  product_id: string;
  order_id: string;
  products?: Product;
}

export interface Order {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  created_at: string;
  order_items?: OrderItem[];
  shipping_address_id?: string;
  user_id: string;
}

export interface AdminCommission extends CommissionRecord {
  commission_amount?: number | any;
  level?: number;
  member_id?: string;
  order_id?: string;
  orders?: Order;
  members?: Member;
  order_items?: OrderItem[];
}

export type Commission = AdminCommission;

export interface AdminCommissionSummary extends CommissionSummary {
  totalCommission: number;
  pendingCommission: number;
  paidCommission: number;
  cancelledCommission: number;
  totalCommissions: number;
  totalMembers: number;
  totalOrders: number;
}

export type Summary = AdminCommissionSummary;

export interface MemberWithCommissions extends Member {
  commissions: AdminCommission[];
  totalCommissionAmount: number;
  totalOrders: number;
  commissionStatuses: {
    pending: number;
    paid: number;
    cancelled: number;
  };
  lastCommissionDate?: string | Date;
}

export interface CommissionsResponse {
  success: boolean;
  commissions: AdminCommission[];
  summary: AdminCommissionSummary;
  error?: string;
}

// Member-specific types
export interface MemberCommission {
  id: string;
  commission_amount: number;
  level: number;
  status: 'pending' | 'paid' | 'cancelled';
  created_at: string;
  order_id: string;
  order?: {
    id: string;
    order_number: string;
    total_amount: number;
    status: string;
    created_at: string;
    order_items?: OrderItem[];
  };
  order_items?: Array<{
    id: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    product_id: string;
    products?: {
      product_name: string;
      product_images?: Array<{ image_url: string }>;
    };
  }>;
  customer?: {
    id: string;
    email: string;
    full_name?: string |any;
    phone?: string;
    avatar_url?: string;
  };
  member_id: string;
  member?: Member;
}

export interface MemberCommissionSummaryStats {
  totalCommission: number;
  pendingCommission: number;
  paidCommission: number;
  totalOrders: number;
  totalCustomers: number;
}

export type MemberCommissionSummary = MemberCommission[];