interface LoadingStateProps {
  message?: string;
  fullScreen?: boolean;
}

export function LoadingState({ 
  message = "Loading...",
  fullScreen = false 
}: LoadingStateProps) {
  const containerClass = fullScreen 
    ? "min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 flex items-center justify-center"
    : "flex items-center justify-center py-12";
    
  return (
    <div className={containerClass}>
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600 mx-auto"></div>
        <p className="mt-4 text-slate-600 font-medium">{message}</p>
      </div>
    </div>
  );
}