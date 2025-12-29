//app/components/customer-layout.tsx

'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { 
  FiPackage, 
  FiShoppingCart,
  FiCreditCard,
  FiLogOut,
  FiMenu,
  FiX,
  FiBell,
  FiSearch,
  FiUser,
  FiHome,
  FiHeart,
  FiHelpCircle,
  FiChevronRight
} from 'react-icons/fi';
import { useAuth } from '@/src/lib/auth-context';
import logo from '../favicon.ico';
import Image from "next/image";
import Link from 'next/link';

interface CustomerLayoutProps {
  children: React.ReactNode;
}

interface NavigationItem {
  name: string;
  href: string;
  icon: any;
  current: boolean;
}

export default function CustomerLayout({ children }: CustomerLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  
  const { user, signOut, isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  const customerNavigation: NavigationItem[] = [
    { name: 'Dashboard', href: '/dashboard/customer', icon: FiHome, current: pathname === '/dashboard/customer' },
    { name: 'Products', href: '/dashboard/customer/products', icon: FiPackage, current: pathname?.includes('/products') },
    { name: 'Orders', href: '/dashboard/customer/orders', icon: FiShoppingCart, current: pathname?.includes('/orders') },
    { name: 'Payments', href: '/dashboard/customer/payments', icon: FiCreditCard, current: pathname?.includes('/payments') },
    { name: 'Wishlist', href: '/dashboard/customer/wishlist', icon: FiHeart, current: pathname?.includes('/wishlist') },
  ];

  const userAvatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-emerald-50">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-emerald-100"></div>
          <div className="absolute inset-0 rounded-full border-4 border-emerald-600 border-t-transparent animate-spin"></div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-[#fcfdfd] selection:bg-emerald-200 selection:text-emerald-900">
      
      {/* --- SLIM PREMIUM NAVBAR --- */}
      <nav 
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 h-14 flex items-center bg-emerald-700 border-b border-emerald-600 ${
          scrolled ? 'shadow-lg shadow-emerald-900/10' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="flex justify-between items-center">
            
            {/* Left: Logo & Mobile Toggle */}
            <div className="flex items-center gap-x-3">
              <button
                type="button"
                className="lg:hidden p-1.5 rounded-lg text-emerald-50 hover:bg-white/10 transition-colors"
                onClick={() => setMobileMenuOpen(true)}
              >
                <FiMenu className="w-5 h-5" />
              </button>

              <Link href="/dashboard/customer" className="flex items-center gap-x-2.5 group">
                <div className="relative w-8 h-8 flex items-center justify-center rounded-lg bg-white shadow-md transform group-hover:rotate-3 transition-transform">
                  <Image src={logo} alt="Logo" className="w-7 h-7 object-contain" />
                </div>
                <span className="text-lg font-black tracking-tight text-white">
                  PROFIT<span className="text-amber-400">PULSE</span>
                </span>
              </Link>
            </div>

            {/* Center: Compact Pill Navigation */}
            <div className="hidden lg:flex items-center  rounded-full p-1 border border-slate-300">
              {customerNavigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`
                    flex items-center gap-x-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200
                    ${item.current
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-emerald-50 hover:bg-white/10'
                    }
                  `}
                >
                  <item.icon className={`h-3.5 w-3.5 ${item.current ? 'text-emerald-600' : 'opacity-80'}`} />
                  <span>{item.name}</span>
                </Link>
              ))}
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center gap-x-3">
              {/* Compact Search */}
              <div className="hidden md:block relative group">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-200 w-3.5 h-3.5" />
                <input
                  type="text"
                  placeholder="Quick search..."
                  className="pl-9 pr-4 py-1.5 rounded-full text-xs w-36 bg-white/10 border border-white/20 text-white placeholder-emerald-200 focus:w-56 focus:bg-white focus:text-emerald-900 focus:placeholder-emerald-400 transition-all duration-300 outline-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center">
                <button className="p-2 rounded-full text-white hover:bg-white/10 transition-all relative">
                  <FiBell className="w-4 h-4" />
                  <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-amber-400 rounded-full ring-2 ring-emerald-700"></span>
                </button>
              </div>

              {/* Divider */}
              <div className="h-6 w-px bg-white/10"></div>

              {/* Profile */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center p-0.5 rounded-full border border-white hover:border-white transition-all"
                >
                  <div className="w-7 h-7 rounded-full bg-linear-to-br from-emerald-900 to-amber-400 p-0.5 shadow-inner">
                    <div className="w-full h-full rounded-full flex items-center justify-center overflow-hidden">
                      {userAvatarUrl ? (
                        <img src={userAvatarUrl} alt="User" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[12px] font-bold text-amber-50">{user?.user_metadata?.full_name?.[0].toUpperCase()}</span>
                      )}
                    </div>
                  </div>
                </button>

                {userMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setUserMenuOpen(false)} />
                    <div className="absolute right-0 mt-3 w-64 bg-white rounded-xl shadow-2xl  p-1.5 z-40 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="px-3 py-3 mb-1 bg-emerald-50/50 rounded-lg">
                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Customer Portal</p>
                        <p className="text-sm font-bold text-slate-900 truncate">{user?.user_metadata?.full_name || 'User'}</p>
                      </div>
                      
                      <div className="space-y-0.5">
                        <MenuLink href="/dashboard/my-profile" icon={FiUser} label="Profile Settings" />
                        <MenuLink href="/dashboard/customer/orders" icon={FiShoppingCart} label="My Orders" />
                        <MenuLink href="/dashboard/customer/help" icon={FiHelpCircle} label="Help Center" />
                        <div className="my-1 "></div>
                        <button 
                          onClick={signOut}
                          className="w-full flex items-center gap-x-3 px-3 py-2 text-xs font-bold text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <FiLogOut className="w-3.5 h-3.5" /> Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* --- MOBILE DRAWER --- */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-60 lg:hidden">
          <div className="fixed inset-0 bg-emerald-950/40 backdrop-blur-sm transition-opacity" onClick={() => setMobileMenuOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-72 bg-white shadow-2xl transform transition-transform duration-300 ease-out">
            <div className="flex flex-col h-full">
              <div className="p-5 bg-emerald-700 text-white flex items-center justify-between">
                <div className="flex items-center gap-x-2">
                  <div className="bg-white p-1 rounded-md"><Image src={logo} alt="Logo" className="w-4 h-4" /></div>
                  <span className="font-bold">ProfitPulse</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="p-1 hover:bg-white/10 rounded-lg"><FiX className="w-5 h-5" /></button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
                {customerNavigation.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-all ${
                      item.current ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-x-3">
                      <item.icon className={`w-4 h-4 ${item.current ? 'text-emerald-600' : 'text-slate-400'}`} />
                      {item.name}
                    </div>
                    <FiChevronRight className={`w-3.5 h-3.5 ${item.current ? 'opacity-100' : 'opacity-0'}`} />
                  </Link>
                ))}
              </div>

              <div className="p-4 ">
                <button onClick={signOut} className="flex items-center justify-center gap-x-2 w-full py-3 bg-red-50 text-red-600 rounded-xl text-xs font-bold hover:bg-red-100 transition-all">
                  <FiLogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- CONTENT AREA --- */}
      <main className="pt-20 pb-12 bg-slate-50"> {/* pt-20 = h-14 navbar + padding */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
         

          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {children}
          </div>
        </div>
      </main>

      {/* Floating Support Button */}
      <button className="fixed bottom-6 right-6 w-12 h-12 bg-emerald-600 text-white rounded-full shadow-xl shadow-emerald-200 flex items-center justify-center hover:bg-emerald-700 hover:scale-110 transition-all z-40">
        <FiHelpCircle className="w-6 h-6" />
      </button>
    </div>
  );
}

function MenuLink({ href, icon: Icon, label }: { href: string; icon: any; label: string }) {
  return (
    <Link 
      href={href} 
      className="flex items-center gap-x-3 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg transition-all group"
    >
      <Icon className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500" />
      {label}
    </Link>
  );
}