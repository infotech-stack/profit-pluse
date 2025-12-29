// lib/role-utils.ts
import { supabase } from "./supabase-client";

export interface AdminFormData {
  email: string;
  password: string;
  full_name: string;
}

export interface AdminProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  role: string;
  created_at: string;
  updated_at: string;
}

// Get user role with proper typing
export const getCurrentUserRole = async (): Promise<'admin' | 'member' | 'customer'> => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) return 'customer';
    
    // Map roles to consistent values
    const role = user.user_metadata?.role;
    
    if (role === 'admin') return 'admin';
    if (role === 'member') return 'member';
    
    // For undefined, empty, or any other value → return 'customer'
    return 'customer';
  } catch (error) {
    console.error('Error getting user role:', error);
    return 'customer';
  }
};

// Check specific roles
export const isAdmin = async (): Promise<boolean> => {
  const role = await getCurrentUserRole();
  return role === 'admin';
};

export const isCustomer = async (): Promise<boolean> => {
  const role = await getCurrentUserRole();
  return role === 'customer';
};

// Helper for member role
export const isMember = async (): Promise<boolean> => {
  const role = await getCurrentUserRole();
  return role === 'member';
};

// API Calls for admin management
export const createNewAdmin = async (adminData: AdminFormData): Promise<any> => {
  try {
    const response = await fetch('/api/admin/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(adminData),
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Failed to create admin');

    return result;
  } catch (error) {
    console.error('Error creating admin:', error);
    throw error;
  }
};

export const getAllAdmins = async (): Promise<AdminProfile[]> => {
  try {
    const response = await fetch('/api/admin/list', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Failed to fetch admins');

    return result.data || [];
  } catch (error) {
    console.error('Error getting admins:', error);
    return [];
  }
};

// Auth Helpers
export const verifyEmailWithCode = async (email: string, code: string): Promise<any> => {
  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'signup',
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error verifying email:', error);
    throw error;
  }
};

export const resendVerificationEmail = async (email: string): Promise<void> => {
  try {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      }
    });

    if (error) throw error;
  } catch (error) {
    console.error('Error resending verification:', error);
    throw error;
  }
};