import { STATUS_OPTIONS as COMMISSION_STATUS_OPTIONS } from "@/src/lib/constants/commissionConstants";
import { PRODUCT_STATUS_CONFIG } from "@/src/lib/constants/productConstants";
import { ORDER_STATUS_OPTIONS } from "@/src/lib/constants/orderConstants";

interface StatusBadgeProps {
  status: string;
  showCount?: number;
  compact?: boolean;
}

// Combine all status options into one array
const ALL_STATUS_OPTIONS = [
  // Convert product config to array format
  ...Object.entries(PRODUCT_STATUS_CONFIG).map(([value, config]) => ({
    value,
    label: config.label,
    color: config.color
  })),
  // Add commission options
  ...COMMISSION_STATUS_OPTIONS,
  // Add order options (remove the 'all' option)
  ...ORDER_STATUS_OPTIONS.filter(opt => opt.value !== 'all')
];

export function StatusBadge({ status, showCount, compact = false }: StatusBadgeProps) {
  const config = ALL_STATUS_OPTIONS.find(opt => opt.value === status) || ALL_STATUS_OPTIONS[0];
  
  if (compact) {
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  }
  
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${config.color}`}>
      {config.label}
      {showCount !== undefined && (
        <span className="ml-1.5">({showCount})</span>
      )}
    </span>
  );
}