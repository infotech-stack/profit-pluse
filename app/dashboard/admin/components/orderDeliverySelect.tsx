//app/dashboard/admin/components/orderDeliverySelect.tsx

import { Truck, Bike, ChevronDown, User, X, Plus } from 'lucide-react';
import { getDeliveryMethodConfig } from '@/src/lib/utils/orderUtils';
import { useState } from 'react';
import { useDrivers } from '@/src/hooks/useDrivers';
import Modal from '@/app/components/common/modal';
import { useDriverAssignments } from '@/src/hooks/useDriverAssignments';
import { FiSearch, FiRefreshCw, FiAlertTriangle, FiCheckCircle } from 'react-icons/fi';
import { GiSteeringWheel } from 'react-icons/gi';
import { LoadingState } from '@/app/components/common/loadingState';

interface OrderDeliverySelectProps {
  value: string | null | undefined;
  onChange: (value: string) => void;
  orderId: string;
  currentAdmin?: string;
  onAssignmentComplete?: (assignmentId: string) => void;
}

export function OrderDeliverySelect({
  value,
  onChange,
  orderId,
  currentAdmin = 'Admin',
  onAssignmentComplete
}: OrderDeliverySelectProps) {
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<string | null>(null);
  const {
    drivers,
    loading: driversLoading,
    error: driversError,
    filteredDrivers,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    fetchDrivers
  } = useDrivers();
  const {
    assignDriver,
    cancelAssignment,
    loading: assigning,
    error: assignmentError
  } = useDriverAssignments();

  const config = getDeliveryMethodConfig(value);
  const DeliveryIcon = config.icon === 'Bike' ? Bike : Truck;

  const currentDriverId = value?.startsWith('own_driver:') ? value.split(':')[1] : null;
  const currentDriver = currentDriverId ? drivers.find(d => d.id === currentDriverId) : null;
  const currentAssignmentId = value?.startsWith('own_driver:') ? value.split(':')[3] : null;

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newValue = e.target.value;
    if (newValue === 'own_driver') {
      if (!currentDriver) {
        setShowDriverModal(true);
      }
    } else {
      if (currentAssignmentId) {
        handleCancelAssignment();
      }
      onChange(newValue);
    }
  };

  const handleAssignDriver = async (driverId: string, driverName: string) => {
    try {
      const response = await assignDriver({
        order_id: orderId,
        driver_id: driverId,
        assigned_by: currentAdmin,
        notes: `Driver ${driverName} assigned manually`
      });
      const driverValue = `own_driver:${driverId}:${driverName}:${response.assignment_id}`;
      onChange(driverValue);
      setSelectedDriver(driverId);
      if (onAssignmentComplete) {
        onAssignmentComplete(response.assignment_id);
      }
      setShowDriverModal(false);
    } catch (error) {
      console.error('Error assigning driver:', error);
    }
  };

  const handleCancelAssignment = async () => {
    if (!currentAssignmentId) return;
    try {
      await cancelAssignment(currentAssignmentId);
      onChange(''); 
      setSelectedDriver(null);
    } catch (error) {
      console.error('Error cancelling assignment:', error);
    }
  };

  const handleModalClose = () => {
    setShowDriverModal(false);
  };

  const selectClasses = `w-full pl-9 pr-8 py-2.5 text-sm font-semibold border rounded-xl focus:outline-none focus:ring-2 cursor-pointer appearance-none shadow-md transition-all duration-300
    ${assigning ? 'opacity-70 cursor-wait' : ''}
    ${value === 'courier' ? 'bg-blue-50 border-blue-300 text-blue-800 focus:ring-blue-500/30' : 
      value?.startsWith('own_driver') ? 'bg-emerald-50 border-emerald-300 text-emerald-800 focus:ring-emerald-500/30' : 
      'bg-slate-50 border-slate-300 text-slate-700 focus:ring-amber-500/30'
    }`;

  return (
    <>
      {/* DELIVERY SELECT COMPONENT */}
      <div className="relative min-w-[170px]">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none z-10">
          <DeliveryIcon className={`w-4 h-4 ${value === 'courier' ? 'text-blue-600' : value?.startsWith('own_driver') ? 'text-emerald-600' : 'text-slate-400'}`} />
        </div>
        <select 
          value={value || ''}
          onChange={handleSelectChange}
          disabled={assigning}
          className={selectClasses}
        >
          <option value="" disabled>Choose Method</option>
          <option value="courier">Courier Partner</option>
          {currentDriver ? (
            <option value={value || ''} className="bg-emerald-100 text-emerald-900 font-bold" disabled>
              {currentDriver.name} (Assigned)
            </option>
          ) : (
            <option value="own_driver">Assign Fleet Driver</option>
          )}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        
        {currentDriver && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setShowDriverModal(true); }}
            className="absolute right-0 top-0 bottom-0 pr-8 text-xs text-emerald-600 hover:text-emerald-800 transition-colors flex items-center"
            title="Manage Driver Assignment"
          >
            <FiCheckCircle className='w-4 h-4' />
          </button>
        )}
      </div>
      
      {/* DRIVER SELECTION MODAL */}
      <Modal
        isOpen={showDriverModal}
        onClose={handleModalClose}
        title="Fleet Driver Assignment"
        subtitle={`Select a driver for Order #${orderId.slice(0, 8)}...`}
        size="lg"
      >
        <div className="space-y-6">
          {/* Error Alert */}
          {(assignmentError || driversError) && (
            <div className="p-4 bg-red-50 border border-red-300 text-red-700 rounded-xl text-sm font-medium flex items-center gap-2">
                <FiAlertTriangle className='w-5 h-5'/> {assignmentError || driversError}
            </div>
          )}

          {/* Current Assignment Info */}
          {currentDriver && (
            <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl flex flex-wrap items-center justify-between shadow-lg">
              <div className='flex items-center gap-3'>
                <GiSteeringWheel className='w-6 h-6 text-amber-600'/>
                <div>
                  <p className="text-base font-bold text-amber-900">Assigned Driver: {currentDriver.name}</p>
                  <p className="text-xs text-amber-700 mt-0.5">Vehicle: {currentDriver.vehicle_number}</p>
                </div>
              </div>
              <button
                onClick={handleCancelAssignment}
                disabled={assigning}
                className="text-sm font-semibold px-4 py-2 bg-white border border-red-400 text-red-600 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50 shadow-md mt-2 md:mt-0"
              >
                <X className='w-4 h-4 inline me-1'/> {assigning ? 'Cancelling...' : 'Cancel Assignment'}
              </button>
            </div>
          )}

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4 p-4 bg-slate-100 rounded-xl border border-slate-200 shadow-inner">
            <input
              type="text"
              placeholder="Search driver by name or vehicle..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 shadow-md"
              disabled={assigning}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 shadow-md shrink-0 w-full sm:w-auto"
              disabled={assigning}
            >
              <option value="all">All Status</option>
              <option value="active">Ready for Orders</option>
              <option value="inactive">Currently Busy</option>
            </select>
            <button onClick={fetchDrivers} className={`p-2.5 rounded-xl bg-white border border-slate-300 text-slate-500 hover:bg-slate-200 shadow-md shrink-0 ${driversLoading ? 'animate-spin' : ''}`}>
                <FiRefreshCw className='w-5 h-5' />
            </button>
          </div>

          {/* Drivers List - FIXED: Changed outer button to div with click handler */}
          <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
            {driversLoading ? (
                <div className="flex justify-center items-center py-8">
                    <LoadingState message='Loading fleet data...' />
                </div>
            ) : filteredDrivers.length === 0 ? (
                <div className="text-center py-8 text-slate-500 font-medium bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    <FiSearch className='w-6 h-6 text-slate-400 mx-auto mb-2'/>
                    No drivers found. {searchTerm && 'Try a broader search.'}
                </div>
            ) : (
              filteredDrivers.map((driver) => {
                const isActive = driver.active_status === 'active';
                const isCurrentlyAssigned = currentDriverId === driver.id;
                
                return (
                  // CHANGED: Outer element is now a div with onClick, not a button
                  <div
                    key={driver.id}
                    onClick={() => !isCurrentlyAssigned && isActive && handleAssignDriver(driver.id, driver.name)}
                    className={`w-full p-4 border rounded-xl transition-all shadow-md cursor-pointer ${
                      !isActive || isCurrentlyAssigned
                        ? 'opacity-70 cursor-not-allowed bg-slate-50'
                        : 'hover:shadow-lg hover:border-emerald-500 hover:bg-emerald-50'
                    } ${
                      isCurrentlyAssigned
                        ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-500/50'
                        : isActive
                          ? 'border-slate-200'
                          : 'border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className='flex items-center gap-4'>
                        {/* Avatar */}
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg shadow-inner ${
                            isActive ? 'bg-emerald-100 text-emerald-800 border-2 border-emerald-300' : 'bg-slate-300 text-slate-600'
                        }`}>
                            {driver.name.charAt(0)}
                        </div>
                        {/* Info */}
                        <div>
                          <div className="font-extrabold text-slate-900 text-lg">{driver.name}</div>
                          <div className="text-sm text-slate-600 mt-1 flex items-center gap-2">
                            <Truck className='w-4 h-4 text-blue-500'/> <span className='font-semibold'>{driver.vehicle_number}</span> 
                          </div>
                        </div>
                      </div>
                      {/* Status & Action Button */}
                      <div className="text-right flex flex-col items-end">
                        <span className={`px-3 py-1 text-xs rounded-full font-bold border shadow-sm ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-slate-100 text-slate-600 border-slate-300'
                          }`}>
                            {isActive ? 'Ready' : 'Busy'}
                        </span>
                        {isCurrentlyAssigned ? (
                          <div className="text-xs font-bold text-amber-700 mt-2">CURRENTLY ASSIGNED</div>
                        ) : (
                          <div className="mt-2">
                            <span
                              className={`text-sm font-semibold px-4 py-1.5 rounded-lg inline-block transition-colors shadow-md ${
                                isActive
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-300 text-slate-700'
                              }`}
                            >
                              <Plus className='w-4 h-4 inline me-1'/> Assign
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              onClick={handleModalClose}
              disabled={assigning}
              className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              <X className='w-4 h-4 inline me-1'/> Close Panel
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}