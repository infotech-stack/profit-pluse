import { IconType } from 'react-icons';
import { Search } from 'lucide-react'; // Assuming you use LucideIcon/Search for consistency

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  icon?: typeof Search; // Use LucideIcon type for better integration
}

export function SearchInput({ 
  value, 
  onChange, 
  placeholder = "Search...",
  className = "",
  icon: Icon = Search // Default to Search icon
}: SearchInputProps) {
  return (
    <div className="relative">
      {Icon && (
        // Icon style updated for better alignment and color
        <Icon className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
      )}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        // Focus style: Emerald ring, wider padding for the icon
        className={`
          w-full pl-10 pr-4 py-2.5 
          text-sm font-medium text-slate-700 
          border border-slate-300 rounded-xl 
          bg-white shadow-inner 
          focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 
          placeholder-slate-400 transition-all duration-200
          ${className}
        `}
      />
    </div>
  );
}