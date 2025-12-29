'use client';

import { JSX, useState } from 'react';
import { FiPlus, FiAlertCircle, FiRefreshCw, FiEdit, FiTrash2, FiEye, FiSearch, FiFilter } from 'react-icons/fi';
import { FaCar, FaUserTie } from 'react-icons/fa';
import { GiSteeringWheel } from 'react-icons/gi';
import { Filter, Search } from 'lucide-react';
import { StatsCard } from '@/app/components/common/statsCard';
import { LoadingState } from '@/app/components/common/loadingState';
import { EmptyState } from '@/app/components/common/emptyState';
import { Table, TableRow, TableCell } from '@/app/components/common/table';
import { SearchInput } from '@/app/components/common/searchInput';
import { FilterSelect } from '@/app/components/common/filterSelect';
import { useDrivers } from '@/src/hooks/useDrivers';
import { DRIVER_STATS_CONFIG, DRIVER_STATUS_OPTIONS } from '@/src/lib/constants/driverConstants';
import type { Driver, DriverStatus } from '@/src/types/driver';
import { DriverForm } from '../components/driverForm';
import DriverDetailsModal from '../components/driverDetailsModal';


export default function DriverManagementPage() {
  const [showForm, setShowForm] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [viewingDriver, setViewingDriver] = useState<Driver | null>(null);
  
  const {
    session,
    loading,
    error,
    stats,
    filteredDrivers,
    searchTerm,
    statusFilter,
    fetchDrivers,
    deleteDriver,
    updateDriverStatus,
    setSearchTerm,
    setStatusFilter,
  } = useDrivers();

  const handleSubmit = async (driverData: any) => {
    if (!session) {
      alert('Admin authentication required. Please login.');
      return;
    }

    try {
      const url = '/api/admin/driver';
      const method = editingDriver ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(driverData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save driver');
      }

      await fetchDrivers();
      setEditingDriver(null);
      setShowForm(false);
      
    } catch (err: any) {
      console.error('Error saving driver:', err);
      alert(err.message);
    }
  };

  // Update the table cell for actions to include view button:
  const actionsCell = (driver: Driver) => (
    <TableCell className='pr-6'>
      <div className="flex items-center gap-1">
        <button
          onClick={() => setViewingDriver(driver)}
          className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-2 rounded-full transition-colors"
          title="View driver details"
        >
          <FiEye size={18} />
        </button>
        <button
          onClick={() => {
            setEditingDriver(driver);
            setShowForm(true);
          }}
          className="text-amber-600 hover:text-amber-800 hover:bg-amber-50 p-2 rounded-full transition-colors"
          title="Edit driver"
        >
          <FiEdit size={18} />
        </button>
        <button
          onClick={() => {
            if (confirm(`Are you sure you want to delete ${driver.name}? This action cannot be undone.`)) {
              deleteDriver(driver.id);
            }
          }}
          className="text-red-600 hover:text-red-800 hover:bg-red-50 p-2 rounded-full transition-colors"
          title="Delete driver"
        >
          <FiTrash2 size={18} />
        </button>
      </div>
    </TableCell>
  );

  return (
    <div className="min-h-screen pb-8">
      {/* Header Section */}
      <div className="mb-8 border-b border-slate-200 pb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Driver Fleet Management</h1>
            <p className="text-slate-500 mt-1 font-medium">Oversee driver accounts, vehicles, and operational status.</p>
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={fetchDrivers}
              disabled={loading}
              className="flex items-center gap-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 px-4 py-2.5 rounded-xl font-semibold transition-colors duration-200 disabled:opacity-50 shadow-sm"
            >
              <FiRefreshCw className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              onClick={() => {
                setEditingDriver(null);
                setShowForm(!showForm);
              }}
              className="flex items-center gap-2 bg-linear-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white px-4 py-2.5 rounded-xl font-semibold transition-colors duration-200 shadow-lg shadow-emerald-500/30"
            >
              <FiPlus className="text-lg" />
              {showForm ? 'View Fleet' : 'Add Driver'}
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-8 p-4 bg-red-50 border border-red-300 rounded-xl shadow-md">
          <div className="flex items-center gap-3 text-red-700">
            <FiAlertCircle className='w-5 h-5' />
            <span className="font-semibold">System Error:</span>
            <span className='text-sm'>{error}</span>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-6 mb-10">
        {DRIVER_STATS_CONFIG.map((card) => (
          <StatsCard
            key={card.id}
            title={card.title}
            icon={card.icon}
            colors={card.colors}
            value={card.getValue(stats)}
            loading={loading}
          />
        ))}
      </div>

      {/* Conditional Rendering: Form or Table */}
      {showForm ? (
        <DriverForm 
          session={session}
          driver={editingDriver}
          onSubmit={handleSubmit}
          onCancel={() => {
            setEditingDriver(null);
            setShowForm(false);
          }}
        />
      ) : (
        <DriversTableSection
          drivers={filteredDrivers}
          loading={loading}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          onEdit={(driver) => {
            setEditingDriver(driver);
            setShowForm(true);
          }}
          onView={(driver) => setViewingDriver(driver)}
          onDelete={deleteDriver}
          onStatusChange={updateDriverStatus}
          actionsCell={actionsCell}
        />
      )}

      {/* Driver Details Modal */}
      <DriverDetailsModal
        driver={viewingDriver}
        isOpen={!!viewingDriver}
        onClose={() => setViewingDriver(null)}
      />
    </div>
  );
}

// Updated DriversTableSectionProps interface
interface DriversTableSectionProps {
  drivers: Driver[];
  loading: boolean;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  statusFilter: DriverStatus;
  setStatusFilter: (filter: DriverStatus) => void;
  onEdit: (driver: Driver) => void;
  onView: (driver: Driver) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: 'active' | 'inactive') => void;
  actionsCell: (driver: Driver) => JSX.Element;
}

function DriversTableSection({
  drivers,
  loading,
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  onView,
  actionsCell
}: DriversTableSectionProps) {
  if (loading) {
    return null;
  }

  const tableHeaders = [
    { label: 'Driver Profile', key: 'driver', className: 'pl-6' },
    { label: 'Contact & Status', key: 'contact' },
    { label: 'Vehicle Details', key: 'vehicle' },
    { label: 'Account Status', key: 'status' },
    { label: 'Actions', key: 'actions', className: 'pr-6' }
  ];

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
      {/* Table Header */}
      <div className="px-6 py-5 border-b border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Fleet Directory</h2>
            <p className="text-sm text-slate-500 mt-1 font-medium">
              Showing <span className='font-semibold text-slate-800'>{drivers.length}</span> active driver{drivers.length !== 1 ? 's' : ''}
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <SearchInput
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search driver name or ID..."
              icon={Search}
              className="sm:w-64"
            />
            
            <FilterSelect
              value={statusFilter}
              onChange={(value) => setStatusFilter(value as DriverStatus)}
              options={DRIVER_STATUS_OPTIONS}
              icon={Filter}
              className="sm:w-40"
            />
          </div>
        </div>
      </div>
      
      {/* Table Content */}
      {drivers.length === 0 ? (
        <EmptyState
          icon={GiSteeringWheel}
          title="No Drivers Found"
          description="The fleet directory is empty or no drivers matched your current filters."
        />
      ) : (
        <Table headers={tableHeaders}>
          {drivers.map((driver) => (
            <TableRow key={driver.id} className="group hover:bg-slate-50 transition-colors duration-150 border-b border-slate-100 last:border-b-0">
              {/* Driver Cell with clickable view */}
              <TableCell className='pl-6 py-4 cursor-pointer' onClick={() => onView(driver)}>
                <div className="flex items-center gap-4">
                  {driver.profile_image ? (
                    <img
                      src={driver.profile_image}
                      alt={driver.name}
                      className="h-10 w-10 rounded-full object-cover shadow-md border-2 border-white"
                    />
                  ) : (
                    <div className="h-10 w-10 bg-linear-to-br from-amber-500 to-emerald-500 rounded-full flex items-center justify-center text-white font-semibold shadow-md text-lg">
                      {driver.name.charAt(0)}
                    </div>
                  )}
                  <div className='min-w-0'>
                    <div className="text-sm font-bold text-slate-900 truncate">{driver.name}</div>
                    <div className="text-xs text-slate-500 font-medium mt-0.5">ID: {driver.id.slice(0, 8)}...</div>
                  </div>
                </div>
              </TableCell>
              
              {/* Contact Cell */}
              <TableCell onClick={() => onView(driver)} className="cursor-pointer">
                <div className="text-sm font-medium text-slate-800">{driver.phone}</div>
                <div className={`text-xs font-semibold mt-0.5 px-2 py-0.5 rounded-full inline-block border ${
                  driver.current_status === 'idle' 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300' 
                    : driver.current_status === 'assigned'
                    ? 'bg-amber-50 text-amber-700 border-amber-300'
                    : 'bg-slate-50 text-slate-700 border-slate-300'
                }`}>
                  {driver.current_status || 'Offline'}
                </div>
              </TableCell>
              
              {/* Vehicle Cell */}
              <TableCell onClick={() => onView(driver)} className="cursor-pointer">
                <div className="text-sm font-medium text-slate-800 flex items-center gap-1">
                  <FaCar className='w-4 h-4 text-slate-400'/>
                  {driver.vehicle_type || 'N/A'}
                </div>
                <div className="text-xs text-slate-500 font-medium mt-0.5">Plate: {driver.vehicle_number || 'N/A'}</div>
              </TableCell>
              
              {/* Status Cell */}
              <TableCell>
                <select
                  value={driver.active_status}
                  onChange={(e) => {
                    // You'll need to implement updateDriverStatus in your hook
                    // updateDriverStatus(driver.id, e.target.value as 'active' | 'inactive')
                  }}
                  className={`px-3 py-1.5 text-sm font-semibold rounded-xl border shadow-sm ${
                    driver.active_status === 'active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  } transition-colors cursor-pointer focus:ring-1 focus:ring-amber-500/30`}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </TableCell>
              
              {/* Actions Cell */}
              {actionsCell(driver)}
            </TableRow>
          ))}
        </Table>
      )}
      
      {/* Table Footer */}
      <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/50 text-sm text-slate-500 font-medium">
        {drivers.length} {drivers.length !== 1 ? 'drivers' : 'driver'} currently in view.
      </div>
    </div>
  );
}