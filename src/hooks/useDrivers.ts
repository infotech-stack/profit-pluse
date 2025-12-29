// src/hooks/useDrivers.ts
import { useState, useEffect, useCallback } from 'react';
import { Driver, DriverStatus, DriverStats } from '@/src/types/driver';
import { supabase } from '../lib/supabase-client';

export function useDrivers() {
  const [session, setSession] = useState<any>(null);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<DriverStatus>('all');

  // Fetch session and drivers
  const fetchDrivers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);

      if (!session) {
        console.error('No session found');
        setLoading(false);
        return;
      }

      const res = await fetch('/api/admin/driver', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) throw new Error(`Failed to fetch: ${res.statusText}`);

      const data: { drivers: Driver[] } = await res.json();
      setDrivers(data.drivers || []);
    } catch (err: any) {
      if (err.status === 401 || err.status === 403) {
        setError('Unauthorized access. Please login as admin.');
      } else {
        setError(err.message || 'Failed to fetch drivers');
      }
      console.error('Error fetching drivers:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  // Delete driver using fetch
  const deleteDriver = async (id: string) => {
    if (!session) {
      alert('Admin authentication required.');
      return false;
    }

    if (!window.confirm('Are you sure you want to delete this driver?')) return false;

    try {
      const res = await fetch(`/api/admin/driver?id=${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) throw new Error(`Failed to delete: ${res.statusText}`);

      setDrivers(prev => prev.filter(driver => driver.id !== id));
      return true;
    } catch (err: any) {
      setError(err.message);
      console.error('Error deleting driver:', err);
      return false;
    }
  };

  // Update driver status using fetch
  const updateDriverStatus = async (id: string, status: 'active' | 'inactive') => {
    if (!session) {
      alert('Admin authentication required.');
      return false;
    }

    try {
      const res = await fetch('/api/admin/driver', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id, active_status: status }),
      });

      if (!res.ok) throw new Error(`Failed to update: ${res.statusText}`);

      setDrivers(prev => prev.map(driver =>
        driver.id === id ? { ...driver, active_status: status } : driver
      ));
      return true;
    } catch (err: any) {
      setError(err.message);
      console.error('Error updating driver status:', err);
      return false;
    }
  };

  // Save or update driver using fetch
  const saveDriver = async (driverData: any) => {
    if (!session) {
      throw new Error('Admin authentication required.');
    }

    try {
      const method = driverData.id ? 'PUT' : 'POST';
      const res = await fetch('/api/admin/driver', {
        method,
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(driverData),
      });

      if (!res.ok) throw new Error(`Failed to save driver: ${res.statusText}`);

      // Refresh drivers list
      await fetchDrivers();
      return await res.json();
    } catch (err: any) {
      throw new Error(err.message || 'Failed to save driver');
    }
  };

  // Calculate statistics
  const calculateStats = (): DriverStats => ({
    total: drivers.length,
    active: drivers.filter(d => d.active_status === 'active').length,
    inactive: drivers.filter(d => d.active_status === 'inactive').length,
  });

  // Filter drivers based on search and status
  const filteredDrivers = drivers.filter(driver => {
    const matchesSearch =
      driver.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      driver.phone.includes(searchTerm) ||
      driver.vehicle_number.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || driver.active_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = calculateStats();

  return {
    // State
    session,
    drivers,
    loading,
    error,
    searchTerm,
    statusFilter,
    stats,
    filteredDrivers,

    // Actions
    setSearchTerm,
    setStatusFilter,
    fetchDrivers,
    deleteDriver,
    updateDriverStatus,
    saveDriver,

    // Derived
    hasDrivers: drivers.length > 0,
  };
}
