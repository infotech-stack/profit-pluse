import { IconType } from 'react-icons';
import { FaFilter } from 'react-icons/fa';

interface EmptyStateProps {
  icon?: IconType;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ 
  icon: Icon = FaFilter, 
  title, 
  description, 
  action 
}: EmptyStateProps) {
  return (
    <div className="px-8 py-16 text-center">
      <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-emerald-100 mb-4">
        <Icon className="h-8 w-8 text-emerald-600" />
      </div>
      <p className="text-lg font-semibold text-slate-900 mb-2">{title}</p>
      <p className="text-slate-600 max-w-md mx-auto mb-6">{description}</p>
      {action}
    </div>
  );
}