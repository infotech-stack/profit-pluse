// src/lib/utils/index.ts - Common shared utilities
export const formatCurrency = (amount: number, currency: string = 'INR', minimumFractionDigits: number = 0, maximumFractionDigits: number = 2): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(amount);
};

export const formatDate = (dateInput: string | Date | undefined, options: { includeTime?: boolean; locale?: string } = {}): string => {
  const { includeTime = false, locale = 'en-IN' } = options;
  
  if (!dateInput) return 'N/A';
  
  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return 'Invalid Date';
    
    return date.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...(includeTime && {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  } catch {
    return 'N/A';
  }
};