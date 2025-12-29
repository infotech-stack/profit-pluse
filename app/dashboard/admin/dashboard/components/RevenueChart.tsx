'use client';

import React, { useMemo } from 'react';
import { 
  AreaChart, 
  Area,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface RevenueChartProps {
  data: Array<{
    date: string;
    revenue: number;
  }>;
  timeRange: string;
  isMobile?: boolean;
}

export default function RevenueChart({ data, isMobile = false }: RevenueChartProps) {
  
  // Logic to only take the LAST 7 DAYS for a clean, focused look
  const weeklyData = useMemo(() => {
    if (!data || data.length === 0) return [];
    // Slice the last 7 entries
    return data.slice(-7);
  }, [data]);

  // Refined Currency Formatter
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      notation: value > 9999 ? 'compact' : 'standard',
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Modern Date Formatter specifically for a 7-day view
  const formatXAxis = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'short' }); // "Mon", "Tue", etc.
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      return (
        <div className="bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-2xl border border-slate-100 min-w-40 animate-in fade-in zoom-in duration-200">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
            {new Date(point.date).toLocaleDateString('en-US', { 
              weekday: 'long',
              month: 'short', 
              day: 'numeric'
            })}
          </p>
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 font-bold uppercase">Daily Revenue</span>
            <span className="text-xl font-black text-emerald-600">
              {formatCurrency(point.revenue)}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[9px] font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded-lg w-fit">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            LIVE DATA
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-full min-h-80 pt-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={weeklyData}
          margin={{ 
            top: 20, 
            right: 20, 
            left: isMobile ? -25 : 0, 
            bottom: 20 
          }}
        >
          <defs>
            <linearGradient id="revenueGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
              <stop offset="50%" stopColor="#10b981" stopOpacity={0.1}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
          </defs>
          
          <CartesianGrid 
            strokeDasharray="0" 
            vertical={false} 
            stroke="#f1f5f9" 
            strokeWidth={1}
          />
          
          <XAxis 
            dataKey="date"
            tickFormatter={formatXAxis}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#64748b', fontSize: 12, fontWeight: 700 }}
            dy={15}
          />
          
          <YAxis 
            axisLine={false}
            tickLine={false}
            tickFormatter={(val) => `₹${new Intl.NumberFormat('en-IN', { notation: 'compact' }).format(val)}`}
            tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }}
            dx={isMobile ? 10 : -10}
          />
          
          <Tooltip 
            content={<CustomTooltip />} 
            cursor={{ stroke: '#10b981', strokeWidth: 2, strokeDasharray: '6 6' }}
          />
          
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#10b981"
            strokeWidth={4}
            fillOpacity={1}
            fill="url(#revenueGlow)"
            animationDuration={2000}
            activeDot={{ 
              r: 8, 
              fill: '#10b981', 
              stroke: '#fff', 
              strokeWidth: 3,
              className: "shadow-xl"
            }}
            dot={{
              r: 4,
              fill: '#fff',
              stroke: '#10b981',
              strokeWidth: 2,
              fillOpacity: 1
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}