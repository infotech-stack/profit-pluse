'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { LoadingState } from '../components/common/loadingState';
import DriverNavbar from '../components/driver-layout';

interface DriverLayoutWrapperProps {
  children: React.ReactNode;
}

export default function DriverLayoutWrapper({ children }: DriverLayoutWrapperProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [driverData, setDriverData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Memoize the auth check function
  const checkAuth = useCallback(() => {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      const driverDataStr = localStorage.getItem('driver_data') || 
                            sessionStorage.getItem('driver_data');
      const token = localStorage.getItem('driver_token') || 
                    sessionStorage.getItem('driver_token');

      return { driverDataStr, token };
    } catch (error) {
      console.error('Auth error:', error);
      return null;
    }
  }, []); // Empty dependency array - function never changes

  // Check if login page
  const isLoginPage = useMemo(() => pathname === '/driver/login', [pathname]);

  // Single useEffect for auth handling
  useEffect(() => {
    // Skip auth check for login page
    if (isLoginPage) {
      setLoading(false);
      return;
    }

    const authData = checkAuth();
    
    if (!authData || !authData.token || !authData.driverDataStr) {
      router.push('/driver/login');
      return;
    }

    try {
      const parsedData = JSON.parse(authData.driverDataStr);
      
      // Check token expiry
      if (parsedData.expires_at && parsedData.expires_at < Date.now()) {
        localStorage.removeItem('driver_token');
        localStorage.removeItem('driver_data');
        sessionStorage.removeItem('driver_token');
        sessionStorage.removeItem('driver_data');
        router.push('/driver/login');
        return;
      }

      setDriverData(parsedData);
    } catch (error) {
      console.error('Error parsing driver data:', error);
      router.push('/driver/login');
    } finally {
      // Always set loading to false after auth check
      setTimeout(() => setLoading(false), 100); // Small delay for smooth transition
    }
  }, [isLoginPage, router, checkAuth]);

  // For login page - no loading state
  if (isLoginPage) {
    return (
      <div>
        <main>
          {children}
        </main>
      </div>
    );
  }

  // Show loading state only when actually loading
  if (loading || !driverData) {
    return <LoadingState message="Verifying session..." fullScreen />;
  }

  const layoutDriverData = {
    name: driverData.name || driverData.full_name || 'Driver',
    role: driverData.role || 'driver',
    profile_image: driverData.profile_image || driverData.avatar || '/default-avatar.png',
    vehicle_number: driverData.vehicle_number || driverData.vehicle?.plate_number,
    vehicle_type: driverData.vehicle_type || driverData.vehicle?.type
  };

  return (
    <div className='bg-slate-50'>
      <DriverNavbar driverData={layoutDriverData} />
      <main>
        <div>
          {children}
        </div>
      </main>
    </div>
  );
}