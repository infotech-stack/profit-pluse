// app/components/common/table.tsx
import { ReactNode, MouseEvent } from 'react';

interface TableHeader {
  label: ReactNode | string;
  key: string;
  className?: string;
  sortable?: boolean;
}

interface TableProps {
  children: ReactNode;
  headers: readonly TableHeader[];
  compact?: boolean;
  striped?: boolean;
  hover?: boolean;
  className?: string;
}

export function Table({ 
  children, 
  headers, 
  className = '',
  compact = false,
  striped = true,
  hover = true
}: TableProps) {
  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {headers.map((header) => (
                <th 
                  key={header.key} 
                  className={`
                    ${compact ? 'py-2 px-4' : 'py-3 px-6'} 
                    text-left text-xs font-semibold text-slate-700 uppercase tracking-wider 
                    ${header.className || ''}
                  `}
                >
                  {header.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={`divide-y divide-slate-200 ${striped ? 'bg-white' : ''}`}>
            {children}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// TableRow component
interface TableRowProps {
  children: ReactNode;
  onClick?: () => void;
  selected?: boolean;
  className?: string;
}

export function TableRow({ children, onClick, selected, className = '' }: TableRowProps) {
  return (
    <tr 
      onClick={onClick}
      className={`
        ${onClick ? 'cursor-pointer' : ''}
        ${selected ? 'bg-emerald-50 border-l-4 border-l-emerald-500' : ''}
        hover:bg-slate-50 transition-colors
        ${className}
      `}
    >
      {children}
    </tr>
  );
}

// TableCell component WITH onClick prop added
interface TableCellProps {
  children: ReactNode;
  className?: string;
  colSpan?: number;
  onClick?: (e: MouseEvent) => void;
}

export function TableCell({ children, className = '', colSpan, onClick }: TableCellProps) {
  return (
    <td 
      colSpan={colSpan}
      onClick={onClick}
      className={`py-4 px-6 text-sm text-slate-900 ${className} ${onClick ? 'cursor-pointer' : ''}`}
    >
      {children}
    </td>
  );
}