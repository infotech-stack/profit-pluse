// app/admin/commissions/components/CommissionDetailCard.tsx
import { Commission } from '@/src/types/commission';
import { FaBox } from 'react-icons/fa';
import { formatCurrency, formatDate, getCommissionTypeLabel } from '@/src/lib/utils/commissionUtils';
import { StatusBadge } from '@/app/components/common/statusBadge';

interface CommissionDetailCardProps {
  commission: Commission;
}

export function CommissionDetailCard({ commission }: CommissionDetailCardProps) {
  return (
    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1">Order Details</p>
          <p className="text-sm font-semibold text-slate-900">
            {commission.orders?.order_number || 'N/A'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {formatDate(commission.created_at || commission.calculationDate)}
          </p>
        </div>
        
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1">Commission Type</p>
          <p className="text-sm font-semibold text-slate-900">
            {getCommissionTypeLabel(commission.commissionType)}
            {commission.level && ` (Level ${commission.level})`}
          </p>
        </div>
        
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1">Amount</p>
          <p className="text-lg font-bold text-emerald-600">
            {formatCurrency(commission.commission_amount ?? commission.amount ?? 0)}
          </p>
        </div>
        
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1">Status</p>
          <StatusBadge status={commission.status} />
        </div>
        
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1">Description</p>
          <p className="text-sm text-slate-700 truncate">{commission.description || 'No description'}</p>
        </div>
      </div>
      
      {/* Order Items */}
      {commission.orders?.order_items?.length && (
        <div className="mt-4 pt-4 border-t border-slate-200">
          <div className="flex items-center gap-2 mb-3">
            <FaBox className="h-4 w-4 text-slate-500" />
            <p className="text-sm font-medium text-slate-700">Order Items</p>
            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
              {commission.orders.order_items.length} items
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {commission.orders.order_items.slice(0, 3).map((item) => (
              <div key={item.id} className="p-3 bg-white rounded-lg border border-slate-200">
                <p className="text-sm font-medium text-slate-900 truncate mb-1">
                  {item.products?.product_name}
                </p>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Qty: {item.quantity}</span>
                  <span>Total: {formatCurrency(item.total_price)}</span>
                </div>
              </div>
            ))}
            {commission.orders.order_items.length > 3 && (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-center">
                <span className="text-sm text-slate-600">
                  +{commission.orders.order_items.length - 3} more items
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}