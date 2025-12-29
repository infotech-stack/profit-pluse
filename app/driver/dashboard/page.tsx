// app/driver/dashboard/page.tsx
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  FiPackage, FiCheckCircle, FiDollarSign,
  FiBell, FiMapPin, FiUser, FiAlertTriangle,
  FiNavigation, FiPhone, FiArrowRight,
  FiClock, FiCalendar, FiBarChart2,
  FiChevronRight, FiTruck, FiStar,
  FiSettings, FiTrendingUp, 
  FiX, FiCheckSquare, FiChevronLeft, FiChevronUp
} from 'react-icons/fi';
import { useDriverDashboard } from '@/src/hooks/useDriverDashboard';
import { LoadingState } from '@/app/components/common/loadingState';
import clsx from 'clsx';
import { FaIndianRupeeSign } from 'react-icons/fa6';
import { IndianRupee, Shield, Navigation, Target, TrendingUp, Activity } from 'lucide-react';

interface DriverDashboardProps {
  driverData?: {
    name: string;
    role: string;
    vehicle_number?: string;
    vehicle_type?: string;
  };
}

export default function DriverDashboard({ driverData }: DriverDashboardProps) {
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const {
    assignments, stats, loading, successRate, earnings,
    updateAssignmentStatus, getActionButtons, formatDate, formatCurrency, driverProfile
  } = useDriverDashboard();

  const profileData = driverData || driverProfile || {
    name: 'Driver', role: 'driver', vehicle_number: '', vehicle_type: ''
  };

  const openDirections = (address: any) => {
    if (!address) return;
    const query = encodeURIComponent(`${address.address_line1}, ${address.city}, ${address.postal_code}`);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${query}`, '_blank');
  };

  const sortedAssignments = [...assignments].sort((a, b) =>
    new Date(b.assigned_at).getTime() - new Date(a.assigned_at).getTime()
  );
  const primaryAssignment = sortedAssignments[0] || null;

  if (loading) return <LoadingState message="Loading Dashboard..." fullScreen />;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-3">
                <div className="relative">
                  <div className="h-2.5 w-2.5 bg-emerald-500 rounded-full animate-pulse" />
                  <div className="absolute inset-0 h-2.5 w-2.5 bg-emerald-500 rounded-full animate-ping opacity-60" />
                </div>
                <span className="text-sm font-medium text-gray-600">ACTIVE • ONLINE</span>
              </div>
              
              <div>
                <h1 className="text-3xl lg:text-3xl font-bold text-gray-900">
                  Welcome back, <span className="text-emerald-700">{profileData.name.split(' ')[0]}</span>
                </h1>
                <div className="flex flex-wrap items-center gap-3 mt-4">
                  <div className="inline-flex items-center gap-3 bg-white px-4 py-2.5 rounded-lg shadow-sm border border-gray-200">
                    <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                      <FiTruck className="w-4 h-4 text-emerald-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-700">{profileData.vehicle_type}</span>
                    <span className="font-mono text-sm font-semibold text-gray-900 bg-gray-50 px-2.5 py-1 rounded border border-gray-200">
                      {profileData.vehicle_number}
                    </span>
                  </div>
                  
                  <div className="hidden lg:flex items-center gap-2 text-sm text-gray-500 bg-white px-4 py-2.5 rounded-lg shadow-sm border border-gray-200">
                    <FiCalendar className="w-4 h-4" />
                    {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="bg-white px-5 py-4 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
                <div className="flex items-center gap-4">
                  <div className="h-11 w-11 rounded-lg bg-gray-50 flex items-center justify-center">
                    <FiClock className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">CURRENT TIME</p>
                    <p className="text-lg font-semibold text-gray-900 mt-1">
                      {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              </div>
              
              <button className="relative p-3 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all hover:bg-gray-50 group">
                <FiBell className="w-5 h-5 text-gray-600 transition-colors group-hover:text-emerald-600" />
                <span className="absolute top-2 right-2 h-2 w-2 bg-amber-500 rounded-full border border-white shadow-sm"></span>
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              icon={IndianRupee}
              title="Today's Earnings"
              value={formatCurrency(earnings.earningsToday, 'INR', 0)}
              change="+12% from yesterday"
              trend="up"
              accentColor="emerald"
              delay={0}
            />
            <StatCard
              icon={FiPackage}
              title="Active Deliveries"
              value={stats.in_progress.toString()}
              subtitle="3 assigned today"
              trend="neutral"
              accentColor="amber"
              delay={0.1}
            />
            <StatCard
              icon={FiCheckCircle}
              title="Completed"
              value={stats.delivered.toString()}
              change="+5 today"
              trend="up"
              accentColor="blue"
              delay={0.2}
            />
            <StatCard
              icon={TrendingUp}
              title="Success Rate"
              value={`${successRate}%`}
              change="+2.4% this week"
              trend="up"
              accentColor="violet"
              delay={0.3}
            />
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Current Delivery */}
          <div className="lg:col-span-2 space-y-6">
            {/* Current Delivery Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-100">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-lg bg-gray-50 flex items-center justify-center">
                      <FiTruck className="w-6 h-6 text-gray-600" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">Current Delivery</h2>
                      <p className="text-gray-500 text-sm">
                        {primaryAssignment ? `Order #${primaryAssignment.order?.order_number}` : 'Ready for assignments'}
                      </p>
                    </div>
                  </div>
                  
                  {primaryAssignment && (
                    <div className="bg-emerald-50 rounded-lg px-4 py-2.5 border border-emerald-100">
                      <p className="text-xs font-medium text-emerald-700">ESTIMATED EARNINGS</p>
                      <p className="font-semibold text-emerald-900 text-base flex items-center">
                        <FaIndianRupeeSign className="w-4 h-4 mr-1" />
                        {formatCurrency(primaryAssignment.order?.total_amount)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6">
                {!primaryAssignment ? (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-200">
                      <FiPackage className="w-10 h-10 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready for Delivery</h3>
                    <p className="text-gray-500 mb-6 max-w-sm mx-auto">
                      You're online and ready to accept new delivery requests.
                    </p>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-700 rounded-full text-sm border border-gray-200">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                      Waiting for next assignment
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Delivery Address Card */}
                    <div className="mb-6">
                      <div className="bg-gray-50 rounded-xl p-5 mb-4 border border-gray-200">
                        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-5">
                          <div className="h-12 w-12 rounded-lg bg-white flex items-center justify-center border border-gray-200">
                            <FiMapPin className="w-6 h-6 text-gray-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                              <h3 className="text-base font-semibold text-gray-900">Delivery Address</h3>
                              <span className="text-xs font-medium bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full border border-amber-100">
                                8.5 km away
                              </span>
                            </div>
                            <p className="text-gray-900 font-medium mb-2">
                              {primaryAssignment.address?.address_line1 || 'Loading address...'}
                            </p>
                            <p className="text-gray-600 mb-5">
                              {primaryAssignment.address?.city}, {primaryAssignment.address?.postal_code}
                            </p>
                            
                            <div className="flex flex-col sm:flex-row gap-3">
                              <button
                                onClick={() => openDirections(primaryAssignment.address)}
                                className="px-4 py-3 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 text-sm shadow-sm hover:shadow"
                              >
                                <Navigation className="w-4 h-4" />
                                Start Navigation
                              </button>
                              <a
                                href={`tel:${primaryAssignment.user?.phone}`}
                                className="px-4 py-3 bg-white text-gray-800 border border-gray-300 rounded-lg font-medium hover:border-gray-400 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 text-sm"
                              >
                                <FiPhone className="w-4 h-4" />
                                Call Customer
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Customer & Timing Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-gray-50 flex items-center justify-center">
                              <FiUser className="w-5 h-5 text-gray-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-500 mb-1">CUSTOMER</p>
                              <p className="font-medium text-gray-900">{primaryAssignment.user?.full_name || 'Guest'}</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="bg-white rounded-lg p-4 border border-gray-200">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center">
                              <FiClock className="w-5 h-5 text-amber-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-500 mb-1">ESTIMATED ARRIVAL</p>
                              <p className="font-medium text-gray-900">25-30 min</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Instructions */}
                    {primaryAssignment.notes && (
                      <div className="mb-6">
                        <div className="bg-amber-50 rounded-lg p-4 border border-amber-100">
                          <div className="flex items-start gap-3">
                            <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
                              <FiAlertTriangle className="w-5 h-5 text-amber-700" />
                            </div>
                            <div>
                              <h4 className="font-medium text-amber-900 text-sm mb-1">DELIVERY INSTRUCTIONS</h4>
                              <p className="text-amber-800 text-sm">{primaryAssignment.notes}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Delivery Progress */}
                    <div className="mb-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <h3 className="text-base font-semibold text-gray-900">Delivery Progress</h3>
                        <span className="text-xs font-medium bg-gray-100 text-gray-700 px-3 py-1.5 rounded-full">
                          {primaryAssignment.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="relative px-6">
                        <div className="absolute top-7 left-0 right-0 h-1.5 bg-gray-200 rounded-full">
                          <motion.div 
                            className="absolute top-0 left-0 h-full bg-emerald-600 rounded-full"
                            initial={{ width: '0%' }}
                            animate={{ width: primaryAssignment.status === 'in_progress' ? '50%' : 
                                     primaryAssignment.status === 'delivered' ? '100%' : '0%' }}
                            transition={{ duration: 1.5, ease: "easeOut" }}
                          />
                        </div>
                        
                        <div className="flex justify-between relative z-10">
                          {[
                            { step: 'Pickup', icon: FiPackage, color: 'emerald' },
                            { step: 'In Transit', icon: FiNavigation, color: 'emerald' },
                            { step: 'Delivered', icon: FiCheckCircle, color: 'emerald' }
                          ].map(({ step, icon: Icon, color }, index) => {
                            const isActive = index === 0 || 
                              (index === 1 && ['in_progress', 'delivered'].includes(primaryAssignment.status)) ||
                              (index === 2 && primaryAssignment.status === 'delivered');
                            
                            return (
                              <div key={step} className="flex flex-col items-center">
                                <div className={clsx(
                                  "h-12 w-12 rounded-full flex items-center justify-center mb-2 border-2 transition-all duration-200",
                                  isActive 
                                    ? "bg-emerald-600 border-white shadow-md" 
                                    : "bg-white border-gray-300 text-gray-400"
                                )}>
                                  {isActive ? 
                                    <Icon className="w-5 h-5 text-white" /> : 
                                    <div className="text-sm font-medium">{index + 1}</div>
                                  }
                                </div>
                                <p className={clsx(
                                  "text-xs font-medium",
                                  isActive ? "text-gray-900" : "text-gray-500"
                                )}>
                                  {step}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-6 border-t border-gray-200">
                      <div className="flex flex-col sm:flex-row gap-3">
                        <motion.button
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          onClick={() => updateAssignmentStatus(primaryAssignment.id, 'delivered')}
                          className="flex-1 py-3.5 px-4 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 shadow-sm hover:shadow"
                        >
                          <FiCheckSquare className="w-4 h-4" />
                          Mark as Delivered
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          onClick={() => updateAssignmentStatus(primaryAssignment.id, 'cancelled')}
                          className="flex-1 py-3.5 px-4 bg-white text-red-700 border border-red-200 rounded-lg font-medium hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
                        >
                          <FiX className="w-4 h-4" />
                          Cancel Delivery
                        </motion.button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Performance Metrics */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Performance</h3>
                  <p className="text-sm text-gray-500 mt-1">Weekly overview</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-gray-50 flex items-center justify-center">
                  <FiBarChart2 className="w-5 h-5 text-gray-600" />
                </div>
              </div>
              
              <div className="space-y-5">
                <PerformanceMetric 
                  label="On-time Delivery" 
                  value={`${successRate}%`} 
                  percentage={successRate}
                  icon={Target}
                  color="emerald"
                  delay={0}
                />
                <PerformanceMetric 
                  label="Customer Satisfaction" 
                  value="4.8/5" 
                  percentage={96}
                  icon={FiStar}
                  color="amber"
                  delay={0.1}
                />
                <PerformanceMetric 
                  label="Order Accuracy" 
                  value="99.2%" 
                  percentage={99.2}
                  icon={Shield}
                  color="blue"
                  delay={0.2}
                />
              </div>
            </div>

            {/* Delivery Queue */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Delivery Queue</h3>
                  <span className="bg-amber-50 text-amber-700 text-xs font-medium px-2.5 py-1 rounded-full border border-amber-100">
                    {assignments.length} PENDING
                  </span>
                </div>
              </div>
              
              <div className="p-5">
                <div className="space-y-3">
                  {sortedAssignments.slice(0, 3).map((assignment, index) => (
                    <motion.div
                      key={assignment.id}
                      whileHover={{ x: 2 }}
                      className="p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer border border-gray-200"
                      onClick={() => router.push(`/driver/orders/${assignment.id}`)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className={clsx(
                            "h-10 w-10 rounded-lg flex items-center justify-center",
                            index === 0 
                              ? "bg-amber-50 border border-amber-100" 
                              : "bg-white border border-gray-200"
                          )}>
                            <FiPackage className={clsx(
                              "w-4 h-4",
                              index === 0 ? "text-amber-600" : "text-gray-600"
                            )} />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900 text-sm">
                              ORDER #{assignment.order?.order_number}
                            </h4>
                            <p className="text-xs text-gray-500">
                              {formatDate(assignment.assigned_at, { includeTime: true })}
                            </p>
                          </div>
                        </div>
                        <FiChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <FiMapPin className="w-3 h-3" />
                          <span>{assignment.address?.city || 'Unknown Location'}</span>
                        </div>
                        <span className="font-medium text-emerald-700 flex items-center text-xs">
                          <FaIndianRupeeSign className="w-3 h-3 mr-1" />
                          {formatCurrency(assignment.order?.total_amount)}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
                
                <button
                  onClick={() => router.push('/driver/orders')}
                  className="w-full mt-4 py-2.5 text-sm font-medium text-gray-700 hover:text-emerald-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center justify-center gap-1 border border-gray-300"
                >
                  VIEW ALL DELIVERIES
                  <FiArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-3">
                <QuickAction 
                  icon={FiClock} 
                  label="Take Break" 
                  onClick={() => {}} 
                  color="gray"
                />
                <QuickAction 
                  icon={FiCalendar} 
                  label="Schedule" 
                  onClick={() => router.push('/driver/schedule')}
                  color="amber"
                />
                <QuickAction 
                  icon={FiDollarSign} 
                  label="Earnings" 
                  onClick={() => router.push('/driver/earnings')}
                  color="emerald"
                />
                <QuickAction 
                  icon={FiSettings} 
                  label="Settings" 
                  onClick={() => router.push('/driver/profile')}
                  color="blue"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Components
interface StatCardProps {
  icon: React.ElementType;
  title: string;
  value: string;
  subtitle?: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  accentColor: 'emerald' | 'amber' | 'blue' | 'violet';
  delay: number;
}

function StatCard({ icon: Icon, title, value, subtitle, change, trend, accentColor, delay }: StatCardProps) {
  const accentStyles = {
    emerald: {
      icon: 'text-emerald-600',
      bg: 'bg-emerald-50',
      badge: 'text-emerald-700 bg-emerald-50 border border-emerald-100'
    },
    amber: {
      icon: 'text-amber-600',
      bg: 'bg-amber-50',
      badge: 'text-amber-700 bg-amber-50 border border-amber-100'
    },
    blue: {
      icon: 'text-blue-600',
      bg: 'bg-blue-50',
      badge: 'text-blue-700 bg-blue-50 border border-blue-100'
    },
    violet: {
      icon: 'text-violet-600',
      bg: 'bg-violet-50',
      badge: 'text-violet-700 bg-violet-50 border border-violet-100'
    }
  };

  const style = accentStyles[accentColor];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="space-y-1">
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <h3 className="text-xl font-semibold text-gray-900 mb-1">{value}</h3>
          {subtitle && (
            <p className="text-xs text-gray-500">{subtitle}</p>
          )}
        </div>
        <div className={`h-12 w-12 rounded-lg ${style.bg} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${style.icon}`} />
        </div>
      </div>
      
      {change && (
        <div className="flex items-center gap-2">
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${style.badge}`}>
            {trend === 'up' ? '↑ ' : trend === 'down' ? '↓ ' : ''}{change}
          </span>
        </div>
      )}
    </motion.div>
  );
}

interface PerformanceMetricProps {
  label: string;
  value: string;
  percentage: number;
  icon: React.ElementType;
  color: 'emerald' | 'amber' | 'blue';
  delay: number;
}

function PerformanceMetric({ label, value, percentage, icon: Icon, color, delay }: PerformanceMetricProps) {
  const colorStyles = {
    emerald: { 
      bar: 'bg-emerald-600',
      text: 'text-emerald-700',
      bg: 'bg-emerald-50'
    },
    amber: { 
      bar: 'bg-amber-600',
      text: 'text-amber-700',
      bg: 'bg-amber-50'
    },
    blue: { 
      bar: 'bg-blue-600',
      text: 'text-blue-700',
      bg: 'bg-blue-50'
    }
  };

  const style = colorStyles[color];

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={`h-8 w-8 rounded ${style.bg} flex items-center justify-center`}>
            <Icon className={`w-3.5 h-3.5 ${style.text}`} />
          </div>
          <span className="text-sm text-gray-700">{label}</span>
        </div>
        <span className="text-sm font-medium text-gray-900">{value}</span>
      </div>
      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1.5, ease: "easeOut", delay }}
          className={`h-full ${style.bar} rounded-full`}
        />
      </div>
    </motion.div>
  );
}

interface QuickActionProps {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  color: 'gray' | 'emerald' | 'amber' | 'blue';
}

function QuickAction({ icon: Icon, label, onClick, color }: QuickActionProps) {
  const colorStyles = {
    gray: 'hover:bg-gray-50 hover:text-gray-800',
    emerald: 'hover:bg-emerald-50 hover:text-emerald-800',
    amber: 'hover:bg-amber-50 hover:text-amber-800',
    blue: 'hover:bg-blue-50 hover:text-blue-800'
  };

  const iconBgStyles = {
    gray: 'bg-gray-100',
    emerald: 'bg-emerald-100',
    amber: 'bg-amber-100',
    blue: 'bg-blue-100'
  };

  const iconTextStyles = {
    gray: 'text-gray-600',
    emerald: 'text-emerald-600',
    amber: 'text-amber-600',
    blue: 'text-blue-600'
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`p-3 rounded-lg border border-gray-200 transition-colors flex flex-col items-center gap-2 text-sm ${colorStyles[color]}`}
    >
      <div className={`h-10 w-10 rounded-lg ${iconBgStyles[color]} flex items-center justify-center`}>
        <Icon className={`w-4 h-4 ${iconTextStyles[color]}`} />
      </div>
      <span className="font-medium text-gray-900">{label}</span>
    </motion.button>
  );
}