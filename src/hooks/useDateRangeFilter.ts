// src/hooks/useDateRangeFilter.ts
import { useState, useCallback } from 'react';

export const useDateRangeFilter = () => {
  const [selectedRange, setSelectedRange] = useState<typeof DATE_RANGE_OPTIONS[number]['value']>('week');
  const [customDates, setCustomDates] = useState<{ start: Date | null; end: Date | null }>({
    start: new Date(new Date().setDate(new Date().getDate() - 7)),
    end: new Date(),
  });

  const getDateRange = useCallback(() => {
    const now = new Date();
    const startOfDay = (date: Date) => new Date(date.setHours(0, 0, 0, 0));
    const endOfDay = (date: Date) => new Date(date.setHours(23, 59, 59, 999));

    switch (selectedRange) {
      case 'today':
        const today = new Date();
        return { start: startOfDay(today), end: endOfDay(today) };
      
      case 'yesterday':
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        return { start: startOfDay(yesterday), end: endOfDay(yesterday) };
      
      case 'week':
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return { start: startOfDay(weekAgo), end: endOfDay(now) };
      
      case 'month':
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        return { start: startOfDay(monthAgo), end: endOfDay(now) };
      
      case 'custom':
        return {
          start: customDates.start ? startOfDay(new Date(customDates.start)) : null,
          end: customDates.end ? endOfDay(new Date(customDates.end)) : null,
        };
      
      default:
        return { start: null, end: null };
    }
  }, [selectedRange, customDates]);

  const isDateInRange = useCallback((dateInput: string | Date | undefined): boolean => {
    if (!dateInput) return false;
    
    const { start, end } = getDateRange();
    if (!start || !end) return true; // Show all if no range selected
    
    try {
      const date = new Date(dateInput);
      if (isNaN(date.getTime())) return false;
      
      return date >= start && date <= end;
    } catch {
      return false;
    }
  }, [getDateRange]);

  return {
    selectedRange,
    setSelectedRange,
    customDates,
    setCustomDates,
    getDateRange,
    isDateInRange,
  };
};

// Constants for date range options
const DATE_RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom Range' },
] as const;