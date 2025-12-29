//app/components/driver-layout.tsx

'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { FiLogOut, FiUser, FiBell, FiHome, FiPackage, FiChevronDown, FiMenu, FiX, FiTruck } from 'react-icons/fi';
import Image from 'next/image';
import logo from '../favicon.ico'

interface DriverNavbarProps {
  driverData: {
    name: string;
    role: string;
    profile_image: string;
    vehicle_number?: string;
    vehicle_type?: string;
  };
}

export default function DriverNavbar({ driverData }: DriverNavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const safeDriverData = {
    name: driverData?.name || 'Driver',
    role: driverData?.role || 'driver',
    profile_image: driverData?.profile_image || 'https://ui-avatars.com/api/?name=Driver&background=0D9488&color=fff',
    vehicle_number: driverData?.vehicle_number,
    vehicle_type: driverData?.vehicle_type
  };

  const handleLogout = () => {
    localStorage.removeItem('driver_token');
    localStorage.removeItem('driver_data');
    sessionStorage.removeItem('driver_token');
    sessionStorage.removeItem('driver_data');
    router.push('/driver/login');
    router.refresh();
  };

  const navigationItems = [
    { name: 'Dashboard', icon: FiHome, href: '/driver/dashboard' },
    { name: 'My Orders', icon: FiPackage, href: '/driver/orders' },
  ];

  const isActive = (path: string) => pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-emerald-900 border-b border-emerald-800/80 shadow-lg">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          
          {/* Left: Logo & Brand */}
          <div 
            className="flex items-center gap-3 cursor-pointer hover:opacity-90 transition-opacity z-20"
            onClick={() => router.push('/driver/dashboard')}
          >
            <div className="relative h-9 w-9 shrink-0 flex items-center justify-center bg-white rounded-xl shadow-md">
              <Image
                src={logo}
                alt="logo"
                className="object-contain p-1.5"
              />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-base font-bold text-white leading-tight">Driver Portal</h1>
              <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider">
                Partner App
              </span>
            </div>
          </div>

          {/* Center: Navigation - ONLY visible on Large screens (Desktop) to prevent overlap on Tablets */}
          <nav className="hidden lg:flex absolute left-1/2 transform -translate-x-1/2 z-10">
            <div className="flex items-center gap-1 bg-emerald-800/30 rounded-full border border-emerald-700/50 px-1.5 py-1">
              {navigationItems.map((item) => (
                <button
                  key={item.name}
                  onClick={() => router.push(item.href)}
                  className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                    isActive(item.href)
                      ? 'bg-white text-emerald-900 shadow-sm'
                      : 'text-emerald-100 hover:bg-emerald-700/40 hover:text-white'
                  }`}
                >
                  <item.icon className={`h-4 w-4 ${isActive(item.href) ? 'text-emerald-900' : 'text-emerald-300'}`} />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          </nav>

          {/* Right: User Actions */}
          <div className="flex items-center gap-2 sm:gap-3 z-20">
            {/* Vehicle Info - Only visible on Extra Large screens */}
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-emerald-800/30 rounded-full border border-emerald-700/50">
              <FiTruck className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-xs font-medium text-emerald-100">
                {safeDriverData.vehicle_number || 'No Vehicle'}
              </span>
            </div>

            {/* Notification */}
            <button className="relative p-2 hover:bg-emerald-800/40 rounded-full transition-colors">
              <FiBell className="h-5 w-5 text-emerald-200" />
              <span className="absolute top-1.5 right-2 h-2 w-2 bg-amber-500 rounded-full border border-emerald-900 animate-pulse"></span>
            </button>

            {/* Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2 hover:bg-emerald-800/40 pl-2 pr-1 py-1 rounded-full transition-colors"
              >
                {/* Name hidden on Tablet/Mobile to save space */}
                <div className="text-right hidden lg:block">
                  <p className="text-sm font-medium text-white leading-tight">{safeDriverData.name}</p>
                  <p className="text-[11px] text-emerald-300 capitalize">{safeDriverData.role}</p>
                </div>
                <div className="relative h-8 w-8 rounded-full overflow-hidden border-2 border-emerald-700 shrink-0">
                  <img
                    src={safeDriverData.profile_image}
                    alt={safeDriverData.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <FiChevronDown className={`h-4 w-4 text-emerald-300 transition-transform hidden sm:block ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {isProfileMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                  {/* Profile Header */}
                  <div className="p-4 bg-linear-to-r from-emerald-50 to-emerald-100 border-b border-gray-200">
                    <p className="text-sm font-semibold text-gray-900">{safeDriverData.name}</p>
                    <p className="text-xs text-gray-600 mt-1 capitalize">{safeDriverData.role}</p>
                    {safeDriverData.vehicle_number && (
                      <div className="flex items-center gap-1.5 mt-2 text-xs">
                        <FiTruck className="h-3 w-3 text-emerald-600" />
                        <span className="text-gray-700">{safeDriverData.vehicle_number}</span>
                        {safeDriverData.vehicle_type && (
                          <span className="text-gray-500">• {safeDriverData.vehicle_type}</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Menu Items */}
                  <div className="p-2">
                    <button 
                      onClick={() => { router.push('/driver/profile'); setIsProfileMenuOpen(false); }}
                      className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-gray-50 text-gray-700 transition-colors group"
                    >
                      <div className="p-2 bg-emerald-50 rounded-lg group-hover:bg-emerald-100">
                        <FiUser className="h-4 w-4 text-emerald-600" />
                      </div>
                      <span className="text-sm font-medium">My Profile</span>
                    </button>
                    
               
                  </div>

                  {/* Logout */}
                  <div className="border-t border-gray-100 p-2">
                    <button 
                      onClick={handleLogout}
                      className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-red-50 text-red-600 transition-colors group"
                    >
                      <div className="p-2 bg-red-50 rounded-lg group-hover:bg-red-100">
                        <FiLogOut className="h-4 w-4" />
                      </div>
                      <span className="text-sm font-medium">Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Menu Button - Visible on Tablet and Mobile (lg:hidden) */}
            <button 
              className="lg:hidden p-2 text-emerald-200 hover:bg-emerald-800/40 rounded-lg"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-emerald-800 bg-white shadow-lg animate-in slide-in-from-top-5">
          <div className="p-4 space-y-4">
            {/* User Info */}
            <div className="flex items-center gap-3 p-3 bg-linear-to-r from-emerald-50 to-emerald-100 rounded-lg">
              <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-emerald-600 shrink-0">
                <img
                  src={safeDriverData.profile_image}
                  alt={safeDriverData.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{safeDriverData.name}</p>
                <p className="text-xs text-gray-600 capitalize">{safeDriverData.role}</p>
                {safeDriverData.vehicle_number && (
                  <div className="flex items-center gap-1 mt-1 text-xs">
                    <FiTruck className="h-3 w-3 text-emerald-600" />
                    <span className="text-gray-700">{safeDriverData.vehicle_number}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Mobile Navigation */}
            <div className="space-y-2">
              {navigationItems.map((item) => (
                <button
                  key={item.name}
                  onClick={() => { router.push(item.href); setIsMobileMenuOpen(false); }}
                  className={`flex items-center gap-3 w-full p-3 rounded-lg transition-all ${
                    isActive(item.href)
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div className={`p-2 rounded-lg ${
                    isActive(item.href) ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-600'
                  }`}>
                    <item.icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-medium">{item.name}</span>
                  {isActive(item.href) && (
                    <div className="ml-auto h-2 w-2 bg-emerald-500 rounded-full"></div>
                  )}
                </button>
              ))}
            </div>

            {/* Mobile Menu Items */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <button 
                onClick={() => { router.push('/driver/profile'); setIsMobileMenuOpen(false); }}
                className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-gray-50 text-gray-700"
              >
                <div className="p-2 bg-gray-100 rounded-lg">
                  <FiUser className="h-4 w-4 text-gray-600" />
                </div>
                <span className="text-sm font-medium">My Profile</span>
              </button>
              
              <button 
                onClick={handleLogout}
                className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-red-50 text-red-600"
              >
                <div className="p-2 bg-red-50 rounded-lg">
                  <FiLogOut className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}