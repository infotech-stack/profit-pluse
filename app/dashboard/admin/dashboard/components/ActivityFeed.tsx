'use client';

import { formatDistanceToNow } from 'date-fns';
import { 
  ShoppingCart, 
  UserPlus, 
  CreditCard, 
  Package,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

interface Activity {
  id: string;
  type: 'order' | 'registration' | 'payout' | 'product' | 'commission' | 'alert';
  title: string;
  description: string;
  amount?: number;
  timestamp: string;
  user?: string;
}

interface ActivityFeedProps {
  activities: Activity[];
}

const getActivityIcon = (type: Activity['type']) => {
  switch (type) {
    case 'order':
      return <ShoppingCart className="w-5 h-5 text-emerald-600" />;
    case 'registration':
      return <UserPlus className="w-5 h-5 text-blue-600" />;
    case 'payout':
      return <CreditCard className="w-5 h-5 text-amber-600" />;
    case 'product':
      return <Package className="w-5 h-5 text-purple-600" />;
    case 'commission':
      return <TrendingUp className="w-5 h-5 text-green-600" />;
    case 'alert':
      return <AlertCircle className="w-5 h-5 text-red-600" />;
  }
};

const getAmountColor = (type: Activity['type']) => {
  switch (type) {
    case 'order':
    case 'commission':
      return 'text-emerald-600';
    case 'payout':
      return 'text-amber-600';
    default:
      return 'text-slate-600';
  }
};

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <div className="space-y-1">
      {activities.map((activity) => (
        <div 
          key={activity.id} 
          className="flex items-center justify-between py-3 px-2 rounded-xl hover:bg-slate-50 transition-all duration-200 border-b border-slate-50 last:border-b-0"
        >
          <div className="flex items-center gap-4">
            <div className="p-2 bg-slate-100 rounded-lg shadow-sm">
              {getActivityIcon(activity.type)}
            </div>
            <div>
              <p className="font-semibold text-slate-900">{activity.title}</p>
              <p className="text-sm text-slate-500 font-medium">{activity.description}</p>
              {activity.user && (
                <p className="text-xs text-slate-400 mt-1">By {activity.user}</p>
              )}
            </div>
          </div>
          <div className="text-right">
            {activity.amount !== undefined && activity.amount > 0 && (
              <p className={`font-bold text-sm ${getAmountColor(activity.type)}`}>
                +${activity.amount.toLocaleString()}
              </p>
            )}
            <p className="text-xs text-slate-400 font-medium mt-1">
              {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}