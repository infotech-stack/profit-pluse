//app/components/dashboard-layout.tsx

'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { 
  FiHome, FiPackage, FiCreditCard, FiUsers,  FiSettings, FiLogOut,
  FiMenu, FiX, FiBell, FiSearch, FiUser, FiChevronDown, FiUsers as FiTeam, 
  FiTrendingUp
} from 'react-icons/fi';
import { IoGitNetworkSharp, IoWalletOutline } from "react-icons/io5";
import { TbCoinRupee } from "react-icons/tb";
// NOTE: Assuming this path is correct for your local setup
import { useAuth } from '@/src/lib/auth-context'; 
import logo from '../favicon.ico';
import Image from "next/image";
import Link from 'next/link';
import { BsBoxes } from 'react-icons/bs';
import { GiSteeringWheel } from 'react-icons/gi';


interface DashboardLayoutProps {
  children: React.ReactNode;
}

interface NavigationItem {
  name: string;
  href: string;
  icon: any;
  current: boolean;
  roles: string[];
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const pathname = usePathname();
  
  const { user, signOut, isLoading, isAuthenticated } = useAuth(); 
  const userRole = user?.user_metadata?.role || 'member'; 

  // --- Navigation Logic (Kept from original) ---
  const getNavigation = (role: string): NavigationItem[] => {
    if (role === 'admin') {
      return [
        { name: 'Overview', href: '/dashboard/admin', icon: FiHome, current: pathname === '/dashboard/admin', roles: ['admin'] },
        { name: 'Products', href: '/dashboard/admin/products', icon: FiPackage, current: pathname.startsWith('/dashboard/admin/products'), roles: ['admin'] },
         { name: 'Users', href: '/dashboard/admin/users', icon: FiUsers, current: pathname.startsWith('/dashboard/admin/users'), roles: ['admin'] },
        { name: 'Network', href: '/dashboard/admin/members', icon: IoGitNetworkSharp  , current: pathname.startsWith('/dashboard/admin/members'), roles: ['admin'] },
        { name: 'Drivers', href: '/dashboard/admin/drivers', icon: GiSteeringWheel, current: pathname.startsWith('/dashboard/admin/drivers'), roles: ['admin'] },
        { name: 'Orders', href: '/dashboard/admin/orders', icon: BsBoxes, current: pathname.startsWith('/dashboard/admin/orders'), roles: ['admin'] },
        { name: 'Commissions', href: '/dashboard/admin/commissions', icon: TbCoinRupee, current: pathname.startsWith('/dashboard/admin/commissions'), roles: ['admin'] },
        { name: 'Payouts', href: '/dashboard/admin/payouts', icon: FiCreditCard, current: pathname.startsWith('/dashboard/admin/payouts'), roles: ['admin'] }
      ];
    } else {
      return [
        { name: 'Dashboard', href: '/dashboard/member', icon: FiHome, current: pathname === '/dashboard/member', roles: ['member'] },
        { name: 'Products', href: '/dashboard/member/products', icon: FiPackage, current: pathname.startsWith('/dashboard/member/products'), roles: ['member'] },
        { name: 'Commissions', href: '/dashboard/member/commissions', icon: FiTrendingUp, current: pathname.startsWith('/dashboard/member/commissions'), roles: ['member'] },
        // { name: 'Payouts', href: '/dashboard/my-profile', icon: FaIndianRupeeSign, current: pathname.startsWith('/dashboard/member/payouts'), roles: ['member'] },
        { name: 'My Team', href: '/dashboard/member/my-team', icon: FiTeam, current: pathname.startsWith('/dashboard/member/my-team'), roles: ['member'] },
        { name: 'Wallet', href: '/dashboard/member/wallet', icon: IoWalletOutline, current: pathname.startsWith('/dashboard/member/wallet'), roles: ['member'] },
      ];
    }
  };
  const navigation = getNavigation(userRole || 'member');
  // --- End Navigation Logic ---

  const handleLogout = async () => {
    try {
      setUserMenuOpen(false); 
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // --- Loading/Auth State (Kept from original) ---
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-slate-50 via-emerald-50/30 to-amber-50/30">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-emerald-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }
  // --- End Loading/Auth State ---
  
  const userAvatarUrl = user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    user?.user_metadata?.avatar;


  // --- Reusable Navigation Components (Styled for Dark Sidebar) ---
  const NavItems = ({ closeSidebar }: { closeSidebar?: () => void }) => (
    // Added overflow-y-auto to this list for elegant scrolling if navigation grows
    <ul className="flex flex-1 flex-col gap-y-1 overflow-y-auto pr-2"> 
      {navigation.map((item) => (
        <li key={item.name}>
          <Link
            href={item.href}
            onClick={closeSidebar}
            className={`
              group flex items-center gap-x-4 rounded-xl pl-4 pr-3 py-3 text-sm font-semibold transition-all duration-300 relative
              ${item.current
                ? 'bg-slate-800 text-white border-l-4 border-emerald-500' // Darker fill + Strong Emerald left border
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50' // Subtle Dark Hover
              }
            `}
          >
            <item.icon className={`h-5 w-5 shrink-0 transition-colors duration-300 ${
              item.current 
                ? 'text-emerald-300' // Light emerald for the active icon 
                : 'text-emerald-300 group-hover:text-white' 
            }`} />
            <span>{item.name}</span>
            
            {/* Amber Accent (Subtle Dot on the right) */}
            {item.current && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-amber-400 rounded-full"></div>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );

  const BottomNav = ({ closeSidebar }: { closeSidebar?: () => void }) => (
    <div className="mt-auto pt-6 border-t border-slate-700/50 pr-2">
      <ul className="space-y-1">
        <li>
          <Link
            href={userRole === 'admin' ? '/dashboard/admin/settings' : '/dashboard/member/settings'}
            onClick={closeSidebar}
            className="flex items-center gap-x-4 rounded-xl px-4 py-3 text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-700/50 transition-all duration-300"
          >
            <FiSettings className="h-5 w-5 text-emerald-300" />
            <span>Settings</span>
          </Link>
        </li>
        <li>
          <button
            onClick={() => {
              closeSidebar?.();
              handleLogout();
            }}
            className="flex items-center gap-x-4 rounded-xl px-4 py-3 text-sm font-semibold text-slate-300 hover:text-rose-400 hover:bg-slate-700/50 w-full text-left transition-all duration-300"
          >
            <FiLogOut className="h-5 w-5 text-rose-400" />
            <span>Sign Out</span>
          </button>
        </li>
      </ul>
    </div>
  );
  // --- End Reusable Navigation Components ---

  return (
    <div className="min-h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar for Desktop */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-64 lg:flex-col">
        {/* Dark Sidebar with depth effect */}
        {/* Added pr-6 to allow a small internal right padding for scrollbar visibility/breathing room */}
        <div className="flex flex-col h-full gap-y-8 bg-slate-900 shadow-2xl px-4 py-8"> 
          
          {/* Logo Section - FIX: White background for logo visibility */}
          <div className="flex items-center gap-x-3 px-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white border border-slate-700 shadow-inner ring-1 ring-slate-600">
              <Image 
                src={logo}
                alt="ProfitPulse Logo"
                className="w-8 h-8 object-contain"
              />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight bg-linear-to-r from-emerald-400 to-amber-300 text-transparent bg-clip-text">
                PROFITPULSE
              </h1>
              <p className="text-xs text-slate-300 font-semibold mt-0.5 uppercase tracking-wider">Platform</p>
            </div>
          </div>

          {/* Navigation */}
          {/* Main flex container for NavItems and BottomNav to occupy full height */}
          <nav className="flex flex-1 flex-col h-full"> 
            <NavItems />
            <BottomNav />
          </nav>
        </div>
      </div>

      {/* Mobile Sidebar (Kept Light Theme for better contrast on mobile overlay) */}
      {sidebarOpen && (
        <div className="lg:hidden">
          {/* Backdrop */}
          <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          {/* Mobile Panel - White for readability */}
          <div className="fixed inset-y-0 left-0 z-40 w-80 bg-white overflow-y-auto shadow-2xl border-r border-slate-200">
            <div className="flex flex-col h-full px-6">
              {/* Header */}
              <div className="flex items-center justify-between mt-6 mb-8">
                <div className="flex items-center gap-x-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white border border-slate-200 shadow-sm">
                    <Image src={logo} alt="ProfitPulse Logo" className="w-8 h-8 object-contain"/>
                  </div>
                  <div>
                    <h1 className="text-lg font-bold text-slate-900">PROFITPULSE</h1>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">Business Platform</p>
                  </div>
                </div>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-700 hover:bg-slate-200 transition-colors duration-200"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation (Mobile Light theme style - refined active link) */}
              <nav className="flex-1 overflow-y-auto">
                <ul className="space-y-1">
                {navigation.map((item) => (
                    <li key={item.name}>
                    <Link
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`
                        group flex items-center gap-x-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 relative
                        ${item.current
                            ? 'bg-emerald-50 text-emerald-700 border-l-4 border-emerald-500 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }
                        `}
                    >
                        <item.icon className={`h-5 w-5 shrink-0 ${
                        item.current 
                            ? 'text-emerald-600' 
                            : 'text-slate-400 group-hover:text-emerald-500'
                        }`} />
                        <span>{item.name}</span>
                        {item.current && (
                            <div className="ml-auto w-2 h-2 bg-amber-400 rounded-full"></div>
                        )}
                    </Link>
                    </li>
                ))}
                </ul>
                <div className="mt-8 pt-8 border-t border-slate-200">
                    <BottomNav closeSidebar={() => setSidebarOpen(false)} />
                </div>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Navbar - Elevated and Floating Glass effect */}
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl shadow-lg ring-1 ring-slate-100/50">
          <div className="flex h-16 items-center gap-x-6 px-4 sm:px-6 lg:px-8">
            {/* Mobile Menu Button */}
            <button
              type="button"
              className="lg:hidden p-2 rounded-full text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors duration-200"
              onClick={() => setSidebarOpen(true)}
            >
              <FiMenu className="w-5 h-5" />
            </button>
            
            {/* Search Bar - Modern Chip Style */}
            <div className="flex-1 hidden md:block max-w-xl">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiSearch className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-10 pr-4 py-2 border border-slate-200 rounded-full bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-sm placeholder-slate-500 transition-all duration-200 font-medium shadow-inner"
                  placeholder="Search dashboard, members, products..."
                />
              </div>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-x-4 ml-auto">
              
              {/* Role Badge - Professional Chip */}
              <span className={`hidden sm:inline-flex items-center px-4 py-1.5 rounded-full text-xs font-semibold border ${
                userRole === 'admin' 
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300 shadow-sm' 
                  : 'bg-amber-100 text-amber-800 border-amber-300 shadow-sm'
              }`}>
                {userRole === 'admin' ? 'ADMINISTRATOR' : 'TEAM MEMBER'}
              </span>

              {/* Notifications with Amber Badge */}
              <button className="relative p-2.5 rounded-full text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors duration-200 ring-1 ring-transparent hover:ring-slate-200">
                <FiBell className="w-5 h-5" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-amber-500 rounded-full ring-2 ring-white"></span>
              </button>

              {/* User Profile / Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-x-3 p-1.5 rounded-full hover:bg-slate-100 transition-colors duration-200 ring-2 ring-transparent hover:ring-emerald-100"
                >
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-semibold text-slate-900 truncate max-w-[120px]">
                      {user?.user_metadata?.full_name || 'User'}
                    </p>
                    <p className="text-xs text-slate-500 font-medium capitalize mt-0.5">
                      {userRole}
                    </p>
                  </div>
                  
                  {/* Profile Image with elegant gradient ring */}
                  <div className="w-9 h-9 p-0.5 bg-linear-to-br from-emerald-500 to-amber-500 rounded-full flex items-center justify-center shadow-lg overflow-hidden">
                    {userAvatarUrl ? (
                      <img 
                        src={userAvatarUrl} 
                        alt="Profile" 
                        className="w-full h-full object-cover rounded-full bg-white"
                      />
                    ) : (
                      <FiUser className="w-5 h-5 text-white" />
                    )}
                  </div>
                  
                  <FiChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 hidden sm:block ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* User Dropdown Menu - Elegant Card */}
                {userMenuOpen && (
                  <div className="absolute right-0 top-14 w-64 bg-white rounded-xl shadow-2xl border border-slate-100 py-2 z-50 transform origin-top-right animate-in fade-in-0 zoom-in-95">
                    <div className="px-4 py-3 border-b border-slate-100">
                      <div className="flex items-center gap-x-3">
                        <div className="w-10 h-10 p-0.5 bg-linear-to-br from-emerald-500 to-amber-500 rounded-full flex items-center justify-center shadow-sm overflow-hidden">
                          {userAvatarUrl ? (
                            <img 
                              src={userAvatarUrl} 
                              alt="Profile" 
                              className="w-full h-full object-cover rounded-full bg-white"
                            />
                          ) : (
                            <FiUser className="w-5 h-5 text-white" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {user?.user_metadata?.full_name || 'User'}
                          </p>
                          <p className="text-xs text-slate-400 truncate mt-0.5">{user?.email}</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="py-1 space-y-1">
                      <Link 
                        href="/dashboard/my-profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-x-3 w-full px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-200 font-medium"
                      >
                        <FiUser className="w-4 h-4 text-slate-400" />
                        My Profile
                      </Link>
                      <Link 
                        href={userRole === 'admin' ? '/dashboard/admin/settings' : '/dashboard/member/settings'}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-x-3 w-full px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-200 font-medium"
                      >
                        <FiSettings className="w-4 h-4 text-slate-400" />
                        Settings
                      </Link>
                    </div>
                    
                    <div className="border-t border-slate-100 pt-1">
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-x-3 w-full px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 transition-colors duration-200 font-medium"
                      >
                        <FiLogOut className="w-4 h-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <main className="py-8 min-h-[calc(100vh-4rem)] overflow-x-hidden">
          <div className="px-4 sm:px-6 lg:px-8 max-w-full">
            <div className="w-full max-w-full overflow-hidden">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}