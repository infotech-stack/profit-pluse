// src/components/dashboard-layout-wrapper.tsx - FIXED VERSION
'use client';

import { useAuth } from '@/src/lib/auth-context';
import CustomerLayout from './customer-layout';
import DashboardLayout from './dashboard-layout';

import { useState, useEffect } from 'react';
import { getCurrentUserRole } from '@/src/lib/role-utils';
import { useRouter, usePathname } from 'next/navigation';

interface DashboardLayoutWrapperProps {
  children: React.ReactNode;
}

export default function DashboardLayoutWrapper({ children }: DashboardLayoutWrapperProps) {
  const { user, isLoading } = useAuth();
  const [userRole, setUserRole] = useState<'admin' | 'member' | 'customer'>('customer');
  const [roleLoading, setRoleLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // === ADD THIS COMMON PAGES LIST HERE ===
  const commonPages = ['my-profile', 'settings', 'notifications']; // update list as needed
  // =======================================

  useEffect(() => {

    
    const fetchUserRole = async () => {
      if (user) {
        try {
          const role = await getCurrentUserRole();
   
          setUserRole(role);
          
          // CRITICAL: Check if we're on the wrong dashboard for our role
          const pathSegments = pathname.split('/');
          const currentPathRole = pathSegments[2]; // /dashboard/admin → admin
          
          // === UPDATED: ignore common pages when deciding to redirect ===
          if (
            currentPathRole &&
            !commonPages.includes(currentPathRole) &&
            currentPathRole !== role
          ) {
            
            // Redirect to correct dashboard via client-side
            router.push(`/dashboard/${role}`);
          }
          // =============================================================
        } catch (error) {
          console.error("Error fetching user role:", error);
        }
      }
      setRoleLoading(false);
    };

    if (!isLoading) {
      fetchUserRole();
    }
  }, [user, isLoading, pathname, router]);

  // If no user and not loading, redirect to login
  useEffect(() => {
    if (!isLoading && !user) {
    
      router.push('/auth/login');
    }
  }, [user, isLoading, router]);

  const loading = isLoading || roleLoading;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-slate-50 via-emerald-50/30 to-amber-50/30">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-emerald-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Don't render anything, the useEffect will handle redirect
    return null;
  }


  // CRITICAL: Check current URL against user role one more time
  const currentPath = pathname.split('/')[2];

  // === UPDATED: also ignore common pages here ===
  if (currentPath && !commonPages.includes(currentPath) && currentPath !== userRole) {
    // Return loading while redirect happens
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }
  // =============================================

  if (userRole === 'customer') {
    return <CustomerLayout>{children}</CustomerLayout>;
  } else {
    return <DashboardLayout>{children}</DashboardLayout>;
  }
}
