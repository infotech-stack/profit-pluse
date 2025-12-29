import { ChevronDown, LucideIcon } from 'lucide-react';
import { Filter } from 'lucide-react';

interface FilterOption {
  value: string;
  label: string;
}

interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly FilterOption[];
  label?: string;
  className?: string;
  icon?: LucideIcon;
}

export function FilterSelect({ 
  value, 
  onChange, 
  options, 
  label,
  className = "",
  icon: Icon = Filter 
}: FilterSelectProps) {
  return (
    <div className={className}>
      {label && (
        // Label is now smaller and has a slight color change
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          // Icon style updated for better alignment and color
          <Icon className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4 pointer-events-none" />
        )}
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          // Sleek appearance, wider padding for the icon
          className={`
            w-full pl-10 pr-4 py-2.5 
            text-sm font-medium text-slate-700
            border border-slate-300 rounded-xl 
            focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 
            bg-white appearance-none cursor-pointer shadow-inner
            transition-all duration-200
          `}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {/* Custom Chevron Down for better control of the arrow */}
        <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4 pointer-events-none" />
      </div>
    </div>
  );
}