'use client';

interface ButtonProps {
  children: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
  className?: string;
}

export function Button({ 
  children, 
  loading = false, 
  disabled = false, 
  type = 'button', 
  onClick,
  variant = 'primary',
  className = ''
}: ButtonProps) {
  const baseClasses = "w-full py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-linear-to-br from-emerald-600 to-amber-600 text-white hover:shadow-xl hover:scale-105 active:scale-95",
    secondary: "bg-white border border-slate-300 text-slate-700 hover:shadow-md hover:border-slate-400"
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${baseClasses} ${variants[variant]} ${className}`}
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
          <span>Processing...</span>
        </div>
      ) : (
        children
      )}
    </button>
  );
}