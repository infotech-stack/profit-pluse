'use client';

import { TrendingUp, TrendingDown } from 'lucide-react';

interface DriverPerformance {
  driver_id: string;
  name: string;
  vehicle_type: string;
  total_assignments: number;
  completed_assignments: number;
  performance: number;
  status: 'active' | 'inactive';
}

interface DriverPerformanceProps {
  drivers: DriverPerformance[];
}

export function DriverPerformance({ drivers }: DriverPerformanceProps) {
  return (
    <div className="space-y-2">
      {drivers.map((driver, index) => (
        <div 
          key={driver.driver_id} 
          className="flex items-center justify-between py-3 px-2 rounded-xl hover:bg-slate-50 transition-all duration-200"
        >
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
              index === 0 ? 'bg-amber-400 text-white shadow-md' : 'bg-slate-100 text-slate-700'
            }`}>
              {index + 1}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-900 truncate">{driver.name}</p>
              <p className="text-xs text-slate-500">{driver.vehicle_type}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2">
              <div className="w-32 bg-slate-200 rounded-full h-2">
                <div 
                  className="bg-emerald-600 h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(driver.performance, 100)}%` }}
                />
              </div>
              <span className="text-sm font-bold text-slate-900 min-w-12">
                {driver.performance.toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center gap-1 justify-end mt-1">
              {driver.performance >= 80 ? (
                <>
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                  <span className="text-xs font-semibold text-emerald-600">
                    Excellent
                  </span>
                </>
              ) : (
                <>
                  <TrendingDown className="w-3 h-3 text-amber-500" />
                  <span className="text-xs font-semibold text-amber-600">
                    Needs improvement
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}