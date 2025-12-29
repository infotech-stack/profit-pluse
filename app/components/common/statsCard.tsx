// app/components/common/statsCard.tsx
import { IconType } from 'react-icons';

interface StatsCardProps {
  id?: string;
  title: string;
  icon: IconType;
  colors: {
    iconBg: string;
    icon: string;
  };
  value: string;
  details?: string;
  loading?: boolean;
  trend?: number | null;
}

export function StatsCard({ 
  id, 
  title, 
  icon: Icon, 
  colors,
  value, 
  details,
  loading = false,
  trend 
}: StatsCardProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-200 animate-pulse">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-3">
            <div className="h-4 bg-slate-200 rounded w-1/3"></div>
            <div className="h-8 bg-slate-200 rounded w-1/2"></div>
            <div className="h-3 bg-slate-200 rounded w-2/3"></div>
          </div>
          <div className="h-12 w-12 rounded-xl bg-slate-200"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-200 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-slate-900 mb-2">{value}</p>
          {details && (
            <p className="text-xs text-slate-500">{details}</p>
          )}
          {trend !== null && trend !== undefined && (
            <span className={`text-xs font-medium ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend > 0 ? '↗' : '↘'} {Math.abs(trend)}% from last month
            </span>
          )}
        </div>
        <div className={`h-12 w-12 rounded-xl ${colors.iconBg} flex items-center justify-center`}>
          <Icon className={`text-lg ${colors.icon}`} />
        </div>
      </div>
    </div>
  );
}