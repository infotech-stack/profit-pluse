'use client';


interface OrderStatusChartProps {
  data: Array<{
    status: string;
    count: number;
    percentage: string;
  }>;
  isMobile?: boolean;
}

const statusColors: Record<string, string> = {
  confirmed: '#8b5cf6', // Violet
  delivered: '#10b981', // Emerald
  shipped: '#3b82f6',   // Blue
  processing: '#f59e0b', // Amber
  pending: '#f97316',   // Orange
  cancelled: '#ef4444', // Red
};

export default function OrderStatusChart({ data, isMobile = false }: OrderStatusChartProps) {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  // Sort data by count (largest first) to make the chart look organized
  const sortedData = [...data].sort((a, b) => b.count - a.count);

  // Chart dimensions - adjusted for better scaling
  const chartSize = isMobile ? 140 : 180;
  const strokeWidth = isMobile ? 12 : 16;
  const center = chartSize / 2;
  const radius = (chartSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercentage = 0;

  return (
    <div className="flex flex-col xl:flex-row items-center justify-between gap-6 w-full">
      {/* DONUT CHART CONTAINER */}
      <div className="relative shrink-0 animate-in fade-in zoom-in duration-700">
        <svg
          width={chartSize}
          height={chartSize}
          viewBox={`0 0 ${chartSize} ${chartSize}`}
          className="transform -rotate-90" // Start from top
        >
          {/* Background Track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke="#f1f5f9" // slate-100
            strokeWidth={strokeWidth}
          />

          {/* Data Segments */}
          {sortedData.map((item, index) => {
            const percentValue = parseFloat(item.percentage);
            if (percentValue <= 0) return null;

            const strokeDasharray = `${(percentValue / 100) * circumference} ${circumference}`;
            const strokeDashoffset = - (cumulativePercentage / 100) * circumference;
            cumulativePercentage += percentValue;

            return (
              <circle
                key={index}
                cx={center}
                cy={center}
                r={radius}
                fill="transparent"
                stroke={statusColors[item.status] || '#64748b'}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            );
          })}
        </svg>

        {/* Center Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest leading-none">Total</span>
          <span className={`font-black text-slate-900 ${isMobile ? 'text-2xl' : 'text-3xl'}`}>
            {total}
          </span>
        </div>
      </div>

      {/* LEGEND / DISTRIBUTION LIST */}
      <div className="flex-1 w-full space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-x-6 gap-y-3">
          {sortedData.map((item, index) => (
            <div 
              key={index} 
              className="group flex flex-col gap-1.5 p-2 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div 
                    className="w-2.5 h-2.5 rounded-full shadow-sm"
                    style={{ backgroundColor: statusColors[item.status] || '#64748b' }}
                  />
                  <span className="text-xs font-bold text-slate-700 capitalize">
                    {item.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                   <span className="text-xs font-black text-slate-900">{item.count}</span>
                   <span className="text-[10px] font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                    {item.percentage}%
                   </span>
                </div>
              </div>
              
              {/* Modern Progress Bar */}
              <div className="relative h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="absolute top-0 left-0 h-full rounded-full transition-all duration-1000 ease-in-out group-hover:brightness-110"
                  style={{ 
                    width: `${item.percentage}%`,
                    backgroundColor: statusColors[item.status] || '#64748b'
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        
        {/* Sub-footer detail */}
        <div className="pt-2 border-t border-slate-100">
           <p className="text-[10px] text-slate-400 italic text-center xl:text-left">
             * Real-time fulfillment tracking enabled
           </p>
        </div>
      </div>
    </div>
  );
}