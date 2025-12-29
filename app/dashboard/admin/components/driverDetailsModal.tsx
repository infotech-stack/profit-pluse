"use client";
import { useState } from "react";
import {
  FiUser,
  FiPhone,
  FiMapPin,
  FiFileText,
  FiCalendar,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiPackage,
  FiTruck,
  FiAlertCircle,
  FiChevronRight,
  FiDownload,
  FiExternalLink,
} from "react-icons/fi";
import { FaMotorcycle, FaCar, FaTruck, FaDownload, FaExternalLinkAlt } from "react-icons/fa";
import { GiSteeringWheel } from "react-icons/gi";
import { BsPhone } from "react-icons/bs";
import { MdEmail, MdLocationOn, MdDateRange } from "react-icons/md";
import type { Driver } from "@/src/types/driver";
import Modal from "@/app/components/common/modal";

interface DriverDetailsModalProps {
  driver: Driver | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function DriverDetailsModal({
  driver,
  isOpen,
  onClose,
}: DriverDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<
    "profile" | "performance" | "documents"
  >("profile");

  if (!driver) return null;

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatShortDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const getVehicleIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case "bike":
      case "scooter":
      case "bike/scooter":
        return <FaMotorcycle className="w-5 h-5" />;
      case "car":
        return <FaCar className="w-5 h-5" />;
      case "truck":
        return <FaTruck className="w-5 h-5" />;
      default:
        return <FaCar className="w-5 h-5" />;
    }
  };

  const tabs = [
    { id: "profile", label: "Profile", icon: FiUser },
    { id: "performance", label: "Performance", icon: FiPackage },
    { id: "documents", label: "Documents", icon: FiFileText },
  ];

  const performanceStats = [
    {
      label: "Total Assigned",
      value: driver.total_assigned_orders || 0,
      icon: FiPackage,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-100",
    },
    {
      label: "Delivered",
      value: driver.total_delivered_orders || 0,
      icon: FiCheckCircle,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-100",
    },
    {
      label: "Failed",
      value: driver.total_failed_orders || 0,
      icon: FiXCircle,
      color: "text-rose-600",
      bgColor: "bg-rose-50",
      borderColor: "border-rose-100",
    },
    {
      label: "Active",
      value: driver.active_orders_count || 0,
      icon: FiClock,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
      borderColor: "border-amber-100",
    },
  ];

  const successRate = driver.total_assigned_orders > 0 
    ? Math.round((driver.total_delivered_orders / driver.total_assigned_orders) * 100) 
    : 0;
  
  const failureRate = driver.total_assigned_orders > 0 
    ? Math.round((driver.total_failed_orders / driver.total_assigned_orders) * 100) 
    : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Driver Details"
      subtitle="Complete driver information and activity"
      size="xxl"
    
    >
      <div className="space-y-4 md:space-y-6">
        {/* Driver Header - Mobile Optimized */}
        <div className="flex flex-col md:flex-row items-start gap-4 p-4 md:p-5 bg-linear-to-br from-slate-50 to-white rounded-xl md:rounded-2xl border border-slate-200 shadow-sm">
          {/* Avatar Section */}
          <div className="flex items-center gap-4 md:shrink-0">
            <div className="relative">
              {driver.profile_image ? (
                <img
                  src={driver.profile_image}
                  alt={driver.name}
                  className="h-16 w-16 md:h-20 md:w-20 rounded-full object-cover border-4 border-white shadow-lg"
                />
              ) : (
                <div className="h-16 w-16 md:h-20 md:w-20 bg-linear-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center text-white text-xl md:text-2xl font-bold shadow-lg">
                  {driver.name.charAt(0)}
                </div>
              )}
              <div className={`absolute -bottom-1 -right-1 w-5 h-5 md:w-6 md:h-6 rounded-full border-2 border-white ${
                driver.active_status === "active" ? "bg-emerald-500" : "bg-rose-500"
              }`} />
            </div>
            
            <div className="md:hidden flex-1">
              <h3 className="text-lg font-bold text-slate-900 truncate">
                {driver.name}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  driver.active_status === "active"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-rose-100 text-rose-800"
                }`}>
                  {driver.active_status === "active" ? "Active" : "Inactive"}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  driver.current_status === "idle"
                    ? "bg-blue-100 text-blue-800"
                    : driver.current_status === "assigned"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-100 text-slate-800"
                }`}>
                  {driver.current_status || "Offline"}
                </span>
              </div>
            </div>
          </div>

          {/* Info Section */}
          <div className="flex-1 w-full">
            <div className="hidden md:flex items-start justify-between mb-3">
              <div>
                <h3 className="text-2xl font-bold text-slate-900">
                  {driver.name}
                </h3>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    driver.active_status === "active"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  }`}>
                    {driver.active_status === "active" ? "Active" : "Inactive"}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    driver.current_status === "idle"
                      ? "bg-blue-100 text-blue-800"
                      : driver.current_status === "assigned"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-100 text-slate-800"
                  }`}>
                    {driver.current_status || "Offline"}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-slate-500 font-medium">
                  Driver ID
                </div>
                <div className="text-sm font-mono font-bold text-slate-700">
                  {driver.id}
                </div>
              </div>
            </div>

            {/* Quick Stats - Mobile */}
            <div className="md:hidden grid grid-cols-2 gap-3 mt-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-xs text-slate-500">Assigned</div>
                <div className="text-lg font-bold text-slate-900">
                  {driver.total_assigned_orders || 0}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="text-xs text-slate-500">Delivered</div>
                <div className="text-lg font-bold text-emerald-700">
                  {driver.total_delivered_orders || 0}
                </div>
              </div>
            </div>

            <div className="mt-4 md:mt-3">
              <p className="text-slate-600 text-sm md:text-base flex items-center gap-2">
                <GiSteeringWheel className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Professional driver since {new Date(driver.created_at).getFullYear()}
                </span>
              </p>
            </div>

            {/* Contact Quick Actions - Mobile */}
            <div className="md:hidden flex items-center gap-3 mt-4 pt-4 border-t border-slate-200">
              {driver.phone && (
                <a
                  href={`tel:${driver.phone}`}
                  className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 text-white py-2 px-3 rounded-lg font-semibold text-sm"
                >
                  <FiPhone className="w-4 h-4" />
                  Call
                </a>
              )}
              {driver.email && (
                <a
                  href={`mailto:${driver.email}`}
                  className="flex-1 flex items-center justify-center gap-2 bg-amber-600 text-white py-2 px-3 rounded-lg font-semibold text-sm"
                >
                  <MdEmail className="w-4 h-4" />
                  Email
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Tab Navigation */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 md:hidden">
          <div className="flex overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 min-w-0 flex flex-col items-center py-3 px-2 border-b-2 transition-all ${
                  activeTab === tab.id
                    ? "border-amber-600 text-amber-700 bg-amber-50"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                <tab.icon className="w-5 h-5 mb-1" />
                <span className="text-xs font-semibold truncate w-full text-center">
                  {tab.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Tab Navigation */}
        <div className="hidden md:block border-b border-slate-200">
          <nav className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-5 py-3 font-semibold text-sm rounded-t-lg border-b-2 transition-all ${
                  activeTab === tab.id
                    ? "border-amber-600 text-amber-700 bg-amber-50"
                    : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="pb-4 md:pb-0">
          {/* Profile Tab */}
          {activeTab === "profile" && (
            <div className="space-y-4 md:space-y-6">
              {/* Contact & Vehicle Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {/* Contact Card */}
                <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 bg-emerald-50 rounded-lg">
                      <FiPhone className="w-5 h-5 text-emerald-600" />
                    </div>
                    <h4 className="text-lg font-bold text-slate-900">
                      Contact Information
                    </h4>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <BsPhone className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs text-slate-500 font-medium">
                          Phone Number
                        </div>
                        <div className="text-base font-semibold text-slate-900">
                          {driver.phone}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MdEmail className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs text-slate-500 font-medium">
                          Email Address
                        </div>
                        <div className="text-base font-semibold text-slate-900 break-all">
                          {driver.email || "Not provided"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Vehicle Card */}
                <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 bg-amber-50 rounded-lg">
                      {getVehicleIcon(driver.vehicle_type)}
                    </div>
                    <h4 className="text-lg font-bold text-slate-900">
                      Vehicle Details
                    </h4>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <div className="text-xs text-slate-500 font-medium">
                        Vehicle Type
                      </div>
                      <div className="text-base font-semibold text-slate-900">
                        {driver.vehicle_type || "N/A"}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs text-slate-500 font-medium">
                          License Plate
                        </div>
                        <div className="text-base font-semibold text-slate-900 font-mono bg-slate-50 p-2 rounded">
                          {driver.vehicle_number || "N/A"}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 font-medium">
                          Driver License
                        </div>
                        <div className="text-base font-semibold text-slate-900">
                          {driver.driver_license_no || "N/A"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Address Card */}
              <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <FiMapPin className="w-5 h-5 text-blue-600" />
                  </div>
                  <h4 className="text-lg font-bold text-slate-900">
                    Address Details
                  </h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: "Address Line 1", value: driver.address_line1 },
                    { label: "Address Line 2", value: driver.address_line2 },
                    { label: "City", value: driver.city },
                    { label: "State", value: driver.state },
                    { label: "Pincode", value: driver.pincode },
                    { label: "Country", value: driver.country },
                  ].map((item, index) => (
                    <div key={index}>
                      <div className="text-xs text-slate-500 font-medium">
                        {item.label}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {item.value || "N/A"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Account & Status Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {/* Account Card */}
                <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 bg-purple-50 rounded-lg">
                      <FiCalendar className="w-5 h-5 text-purple-600" />
                    </div>
                    <h4 className="text-lg font-bold text-slate-900">
                      Account Information
                    </h4>
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: "Joined On", value: formatDate(driver.created_at) },
                      { label: "Last Updated", value: formatDate(driver.updated_at) },
                      { label: "Login Type", value: driver.login_type || "Password" },
                    ].map((item, index) => (
                      <div key={index}>
                        <div className="text-xs text-slate-500 font-medium">
                          {item.label}
                        </div>
                        <div className="text-sm font-semibold text-slate-900">
                          {item.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status Card */}
                <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 bg-emerald-50 rounded-lg">
                      <FiCheckCircle className="w-5 h-5 text-emerald-600" />
                    </div>
                    <h4 className="text-lg font-bold text-slate-900">
                      Account Status
                    </h4>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-700 font-medium">
                        Account Status
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        driver.is_suspended
                          ? "bg-rose-100 text-rose-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}>
                        {driver.is_suspended ? "Suspended" : "Active"}
                      </span>
                    </div>
                    {driver.suspended_at && (
                      <div>
                        <div className="text-xs text-slate-500 font-medium">
                          Suspended Since
                        </div>
                        <div className="text-sm font-semibold text-slate-900">
                          {formatDate(driver.suspended_at)}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-xs text-slate-500 font-medium">
                        Last Delivery
                      </div>
                      <div className="text-sm font-semibold text-slate-900">
                        {driver.last_delivery_time
                          ? formatShortDate(driver.last_delivery_time)
                          : "No deliveries"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Performance Tab */}
          {activeTab === "performance" && (
            <div className="space-y-4 md:space-y-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                {performanceStats.map((stat, index) => (
                  <div
                    key={index}
                    className={`bg-white border ${stat.borderColor} rounded-xl p-3 md:p-4 shadow-sm`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <stat.icon className={`w-4 h-4 md:w-5 md:h-5 ${stat.color}`} />
                      <div className={`text-xs px-2 py-1 rounded-full ${stat.bgColor} ${stat.color} font-semibold`}>
                        {stat.label}
                      </div>
                    </div>
                    <div className={`text-2xl md:text-3xl font-bold ${index === 1 ? 'text-emerald-700' : 'text-slate-900'}`}>
                      {stat.value}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {index === 0 && "All time assigned"}
                      {index === 1 && "Successfully delivered"}
                      {index === 2 && "Cancelled or failed"}
                      {index === 3 && "Currently active"}
                    </div>
                  </div>
                ))}
              </div>

              {/* Performance Metrics */}
              <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                <h4 className="text-lg font-bold text-slate-900 mb-4">
                  Performance Metrics
                </h4>
                <div className="space-y-5">
                  {/* Success Rate */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                        <span className="text-sm font-medium text-slate-900">
                          Success Rate
                        </span>
                      </div>
                      <span className="text-lg font-bold text-emerald-700">
                        {successRate}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${successRate}%` }}
                      />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {driver.total_delivered_orders} successful deliveries
                    </div>
                  </div>

                  {/* Failure Rate */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                        <span className="text-sm font-medium text-slate-900">
                          Failure Rate
                        </span>
                      </div>
                      <span className="text-lg font-bold text-rose-700">
                        {failureRate}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-500 rounded-full transition-all duration-500"
                        style={{ width: `${failureRate}%` }}
                      />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {driver.total_failed_orders} failed deliveries
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                <h4 className="text-lg font-bold text-slate-900 mb-4">
                  Recent Activity
                </h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-linear-to-r from-emerald-50 to-white rounded-lg border border-emerald-100">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-emerald-100 rounded-lg">
                        <FiCheckCircle className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">
                          Last Delivery
                        </div>
                        <div className="text-sm text-slate-500">
                          {driver.last_delivery_time
                            ? formatDate(driver.last_delivery_time)
                            : "No deliveries yet"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-linear-to-r from-amber-50 to-white rounded-lg border border-amber-100">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-100 rounded-lg">
                        <FiClock className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">
                          Current Status
                        </div>
                        <div className="text-sm text-slate-500">
                          {driver.current_status || "Offline"}
                        </div>
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      driver.current_status === "idle"
                        ? "bg-blue-100 text-blue-800"
                        : driver.current_status === "assigned"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-800"
                    }`}>
                      {driver.current_status || "Offline"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Documents Tab */}
          {activeTab === "documents" && (
            <div className="space-y-4 md:space-y-6">
              {/* Document Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {/* Profile Image */}
                <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                  <h4 className="text-lg font-bold text-slate-900 mb-4">
                    Profile Photo
                  </h4>
                  {driver.profile_image ? (
                    <div className="space-y-4">
                      <div className="relative h-48 md:h-64 rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                        <img
                          src={driver.profile_image}
                          alt={`${driver.name}'s profile`}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <a
                          href={driver.profile_image}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-4 rounded-lg font-semibold text-sm transition-colors"
                        >
                          <FiExternalLink className="w-4 h-4" />
                          View Full Size
                        </a>
                        <a
                          href={driver.profile_image}
                          download={`${driver.name}_profile.jpg`}
                          className="flex-1 flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white py-2.5 px-4 rounded-lg font-semibold text-sm transition-colors"
                        >
                          <FiDownload className="w-4 h-4" />
                          Download
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 border-2 border-dashed border-slate-300 rounded-lg">
                      <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-slate-100 flex items-center justify-center">
                        <FiUser className="w-8 h-8 text-slate-400" />
                      </div>
                      <div className="text-slate-500 font-medium">
                        No profile photo uploaded
                      </div>
                    </div>
                  )}
                </div>

                {/* License Image */}
                <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                  <h4 className="text-lg font-bold text-slate-900 mb-4">
                    Driver License
                  </h4>
                  {driver.license_image ? (
                    <div className="space-y-4">
                      <div className="relative h-48 md:h-64 rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                        <img
                          src={driver.license_image}
                          alt={`${driver.name}'s license`}
                          className="absolute inset-0 w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <a
                          href={driver.license_image}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-4 rounded-lg font-semibold text-sm transition-colors"
                        >
                          <FiExternalLink className="w-4 h-4" />
                          View Full Size
                        </a>
                        <a
                          href={driver.license_image}
                          download={`${driver.name}_license.jpg`}
                          className="flex-1 flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white py-2.5 px-4 rounded-lg font-semibold text-sm transition-colors"
                        >
                          <FiDownload className="w-4 h-4" />
                          Download
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 border-2 border-dashed border-slate-300 rounded-lg">
                      <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-slate-100 flex items-center justify-center">
                        <FiFileText className="w-8 h-8 text-slate-400" />
                      </div>
                      <div className="text-slate-500 font-medium">
                        No license uploaded
                      </div>
                      {driver.driver_license_no && (
                        <div className="text-sm text-slate-400 mt-2">
                          License number: {driver.driver_license_no}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Document Status */}
              <div className="bg-white border border-slate-200 rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm">
                <h4 className="text-lg font-bold text-slate-900 mb-4">
                  Document Status
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    {
                      title: "Profile Photo",
                      status: driver.profile_image ? "Verified" : "Pending",
                      icon: FiUser,
                      color: driver.profile_image ? "emerald" : "amber",
                      details: null,
                    },
                    {
                      title: "Driver License",
                      status: driver.license_image ? "Verified" : "Pending",
                      icon: FiFileText,
                      color: driver.license_image ? "emerald" : "amber",
                      details: driver.driver_license_no
                        ? `License: ${driver.driver_license_no}`
                        : null,
                    },
                    {
                      title: "Vehicle Details",
                      status: driver.vehicle_number ? "Registered" : "Not Set",
                      icon: FaCar,
                      color: driver.vehicle_number ? "emerald" : "slate",
                      details: driver.vehicle_number
                        ? `Plate: ${driver.vehicle_number}`
                        : null,
                    },
                  ].map((doc, index) => (
                    <div
                      key={index}
                      className={`p-4 border rounded-lg ${
                        doc.color === "emerald"
                          ? "border-emerald-200 bg-emerald-50"
                          : doc.color === "amber"
                          ? "border-amber-200 bg-amber-50"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className={`p-2 rounded-lg ${
                            doc.color === "emerald"
                              ? "bg-emerald-100"
                              : doc.color === "amber"
                              ? "bg-amber-100"
                              : "bg-slate-100"
                          }`}
                        >
                          <doc.icon
                            className={`w-5 h-5 ${
                              doc.color === "emerald"
                                ? "text-emerald-600"
                                : doc.color === "amber"
                                ? "text-amber-600"
                                : "text-slate-600"
                            }`}
                          />
                        </div>
                        <div>
                          <div className="font-medium text-slate-900">
                            {doc.title}
                          </div>
                          <div
                            className={`text-sm font-semibold ${
                              doc.color === "emerald"
                                ? "text-emerald-700"
                                : doc.color === "amber"
                                ? "text-amber-700"
                                : "text-slate-700"
                            }`}
                          >
                            {doc.status}
                          </div>
                        </div>
                      </div>
                      {doc.details && (
                        <div className="text-xs text-slate-600 font-mono bg-white p-2 rounded border border-slate-200">
                          {doc.details}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Action Footer */}
      <div className="sticky bottom-0 md:hidden bg-white border-t border-slate-200 p-4">
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 border border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
          <button className="flex-1 py-3 px-4 bg-amber-600 text-white font-semibold rounded-lg hover:bg-amber-700 transition-colors">
            Actions
          </button>
        </div>
      </div>
    </Modal>
  );
}