// src/types/profile.ts
export interface UserProfile {
  id: string;
  email: string;
  phone: number | any;
  full_name: string | null;
  avatar_url: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  role: string;
  created_at: string;
  last_sign_in_at: string | any;
  updated_at: string;
}

export interface UpdateProfileData {
  full_name?: string;
  phone?: string;
  avatar_url?: string;
}