// src/lib/api-client.ts
import { supabase } from './supabase-client';

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public data?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

class ApiClient {
  private async getAuthHeaders(): Promise<Record<string, string>> {
    try {
      // Get session with minimal overhead
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        console.warn('No access token found');
        return { 'Content-Type': 'application/json' };
      }
      
      return {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      };
    } catch (error) {
      console.error('Error getting auth headers:', error);
      return { 'Content-Type': 'application/json' };
    }
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(
        errorData.message || `HTTP error! status: ${response.status}`,
        response.status,
        errorData
      );
    }
    
    return response.json();
  }

  async get<T>(url: string, options?: RequestInit): Promise<T> {
    const authHeaders = await this.getAuthHeaders();
    const allHeaders = {
      ...authHeaders,
      ...options?.headers,
    };
    
    const response = await fetch(url, {
      ...options,
      method: 'GET',
      headers: allHeaders,
    });
    
    return this.handleResponse<T>(response);
  }

  async post<T>(url: string, data?: any, options?: RequestInit): Promise<T> {
    const authHeaders = await this.getAuthHeaders();
    const allHeaders = {
      ...authHeaders,
      ...options?.headers,
    };
    
    const response = await fetch(url, {
      ...options,
      method: 'POST',
      headers: allHeaders,
      body: data ? JSON.stringify(data) : undefined,
    });
    
    return this.handleResponse<T>(response);
  }

  async put<T>(url: string, data?: any, options?: RequestInit): Promise<T> {
    const authHeaders = await this.getAuthHeaders();
    const allHeaders = {
      ...authHeaders,
      ...options?.headers,
    };
    
    const response = await fetch(url, {
      ...options,
      method: 'PUT',
      headers: allHeaders,
      body: data ? JSON.stringify(data) : undefined,
    });
    
    return this.handleResponse<T>(response);
  }

  async delete<T>(url: string, options?: RequestInit): Promise<T> {
    const authHeaders = await this.getAuthHeaders();
    const allHeaders = {
      ...authHeaders,
      ...options?.headers,
    };
    
    const response = await fetch(url, {
      ...options,
      method: 'DELETE',
      headers: allHeaders,
    });
    
    return this.handleResponse<T>(response);
  }

  // Optional: Add a method to handle file uploads
  async upload<T>(url: string, formData: FormData, options?: RequestInit): Promise<T> {
    const { data: { session } } = await supabase.auth.getSession();
    
    const headers: Record<string, string> = {};
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
    
    const response = await fetch(url, {
      ...options,
      method: 'POST',
      headers: {
        ...headers,
        ...options?.headers,
      },
      body: formData,
    });
    
    return this.handleResponse<T>(response);
  }
}

// Singleton instance
export const apiClient = new ApiClient();