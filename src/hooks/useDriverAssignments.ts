import { useState, useCallback } from 'react';
import { apiClient } from '@/src/lib/api-client';

interface AssignmentData {
  order_id: string;
  driver_id: string;
  assigned_by?: string;
  notes?: string;
}

interface Assignment {
  id: string;
  order_id: string;
  driver_id: string;
  status: string;
  assigned_at: string;
  assigned_by: string;
  notes: string | null;
  driver_name: string;
  driver_phone: string;
  vehicle_number: string;
  order_number: string;
  order_status: string;
  latest_tracking_status: string;
}

interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  [key: string]: T | any;
}

export function useDriverAssignments() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assignDriver = useCallback(async (data: AssignmentData) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.post('/api/admin/driver-assignments', data) as ApiResponse<{ assignment_id: string }>;
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to assign driver');
      }
      
      return response;
    } catch (err: any) {
      setError(err.message || 'Failed to assign driver');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getAssignments = useCallback(async (filters?: {
    order_id?: string;
    driver_id?: string;
    status?: string;
  }): Promise<Assignment[]> => {
    setLoading(true);
    setError(null);
    
    try {
      const queryParams = new URLSearchParams();
      if (filters?.order_id) queryParams.append('order_id', filters.order_id);
      if (filters?.driver_id) queryParams.append('driver_id', filters.driver_id);
      if (filters?.status) queryParams.append('status', filters.status);
      
      const url = `/api/admin/driver-assignments${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await apiClient.get(url) as ApiResponse<{ assignments: Assignment[] }>;
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to fetch assignments');
      }
      
      return response.assignments || [];
    } catch (err: any) {
      setError(err.message || 'Failed to fetch assignments');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getAssignmentById = useCallback(async (assignmentId: string): Promise<Assignment> => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.get(`/api/admin/driver-assignments/${assignmentId}`) as ApiResponse<{ assignment: Assignment }>;
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to fetch assignment');
      }
      
      return response.assignment;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch assignment');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const cancelAssignment = useCallback(async (assignmentId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.delete(`/api/admin/driver-assignments?id=${assignmentId}`) as ApiResponse;
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to cancel assignment');
      }
      
      return response;
    } catch (err: any) {
      setError(err.message || 'Failed to cancel assignment');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateAssignmentStatus = useCallback(async (
    assignmentId: string, 
    status: string, 
    notes?: string
  ) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.put(`/api/admin/driver-assignments/${assignmentId}`, {
        status,
        notes
      }) as ApiResponse;
      
      if (!response.success) {
        throw new Error(response.message || 'Failed to update assignment');
      }
      
      return response;
    } catch (err: any) {
      setError(err.message || 'Failed to update assignment');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    // Assignment operations
    assignDriver,
    cancelAssignment,
    updateAssignmentStatus,
    
    // Query operations
    getAssignments,
    getAssignmentById,
    
    // State
    loading,
    error,
  };
}