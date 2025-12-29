// app/components/common/expandableRow.tsx
import { ChevronDown, ChevronUp } from 'lucide-react';

interface ExpandableRowProps {
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  expandedContent: React.ReactNode;
  colSpan: number;
}

export function ExpandableRow({ 
  isExpanded, 
  onToggle, 
  children, 
  expandedContent, 
  colSpan 
}: ExpandableRowProps) {
  return (
    <>
      <tr className="hover:bg-slate-50 transition-colors">
        {children}
        <td className="py-4 px-6">
          <button
            onClick={onToggle}
            className="p-2 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 rounded-lg transition-colors"
            title={isExpanded ? "Hide Details" : "View Details"}
            aria-expanded={isExpanded}
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </td>
      </tr>
      
      {isExpanded && (
        <tr>
          <td 
            colSpan={colSpan} 
            className="p-0 bg-emerald-50/30 border-b border-slate-200"
          >
            {expandedContent}
          </td>
        </tr>
      )}
    </>
  );
}