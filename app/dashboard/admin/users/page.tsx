// app/admin/users/page.tsx
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/src/lib/auth-context';
import {
  Search,
  Filter,
  Users,
  User,
  Truck,
  ShoppingBag,
  Mail,
  Phone,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Eye,
  MoreVertical,
  Shield,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  UserX,
  UserCheck,
  MoreHorizontal
} from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/src/lib/supabase-client';
//import { toast } from 'react-hot-toast';

// Interfaces for data types
interface UserStat {
  total_orders: number;
  delivered_count?: number;
}

interface UserData {
  id: string;
  name: string;
  role: 'customer' | 'member' | 'driver' | 'admin';
  phone_number: string | null;
  email: string;
  created_at: string;
  statistics: UserStat;
  status?: string;
  user_status?: "active" | "inactive";
  is_suspended?: boolean;
  suspended_at?: string | null;
}

interface UsersResponse {
  success: boolean;
  users: UserData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    role: string;
    search: string;
  };
  stats?: {
    total_users?: number;
    total_customers?: number;
    total_members?: number;
    total_drivers?: number;
    total_admins?: number;
  };
}

// Suspension Confirmation Modal Component
function SuspendModal({ 
  isOpen, 
  onClose, 
  onConfirm,
  user,
  action 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onConfirm: () => void;
  user: UserData | null;
  action: 'suspend' | 'activate';
}) {
  if (!isOpen || !user) return null;

  const isSuspend = action === 'suspend';
  const title = isSuspend ? 'Suspend User' : 'Activate User';
  const message = isSuspend 
    ? `Are you sure you want to suspend ${user.name}? This will prevent them from accessing the system.`
    : `Are you sure you want to activate ${user.name}? This will restore their access to the system.`;
  const confirmText = isSuspend ? 'Suspend User' : 'Activate User';
  const confirmColor = isSuspend ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700';

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
            <AlertTriangle className="h-6 w-6 text-red-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 text-center mb-2">{title}</h3>
          <p className="text-sm text-gray-500 text-center mb-6">{message}</p>
          
          {user.is_suspended && isSuspend && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
              <div className="flex">
                <AlertTriangle className="h-5 w-5 text-yellow-400" />
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    This user is already suspended since {new Date(user.suspended_at!).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h4 className="text-sm font-medium text-gray-900 mb-2">User Details</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="text-gray-600">Name:</div>
              <div className="text-gray-900">{user.name}</div>
              <div className="text-gray-600">Email:</div>
              <div className="text-gray-900">{user.email}</div>
              <div className="text-gray-600">Role:</div>
              <div className="text-gray-900 capitalize">{user.role}</div>
              <div className="text-gray-600">Status:</div>
              <div className="text-gray-900">
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                  user.is_suspended ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                }`}>
                  {user.is_suspended ? 'Suspended' : 'Active'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className={`px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${confirmColor} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Action Menu Component
function ActionMenu({ 
  user, 
  onView, 
  onSuspend,
  onActivate 
}: { 
  user: UserData; 
  onView: () => void;
  onSuspend: () => void;
  onActivate: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handleView = () => {
    onView();
    setIsOpen(false);
  };

  const handleSuspend = () => {
    onSuspend();
    setIsOpen(false);
  };

  const handleActivate = () => {
    onActivate();
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="text-gray-400 hover:text-gray-600 focus:outline-none"
        title="More Actions"
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
      
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-50 ring-1 ring-black ring-opacity-5">
            <div className="py-1">
              <button
                onClick={handleView}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900"
              >
                <Eye className="mr-3 h-4 w-4 text-gray-400" />
                View Details
              </button>
              
              {user.is_suspended ? (
                <button
                  onClick={handleActivate}
                  className="flex items-center w-full px-4 py-2 text-sm text-green-600 hover:bg-gray-100 hover:text-green-900"
                >
                  <UserCheck className="mr-3 h-4 w-4 text-green-400" />
                  Activate User
                </button>
              ) : (
                <button
                  onClick={handleSuspend}
                  className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-100 hover:text-red-900"
                >
                  <UserX className="mr-3 h-4 w-4 text-red-400" />
                  Suspend User
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function UsersPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  // State
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [stats, setStats] = useState<any>({});
  const [suspending, setSuspending] = useState(false);
  
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [modalAction, setModalAction] = useState<'suspend' | 'activate'>('suspend');

  // Fetch users data
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      // Construct URL parameters for API call
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: limit.toString(),
        ...(roleFilter !== 'all' && { role: roleFilter }),
        ...(search && { search })
      });

      const response = await fetch(`/api/admin/users?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: UsersResponse = await response.json();

      if (data.success) {
        setUsers(data.users);
        setTotalPages(data.pagination.totalPages);
        setTotalUsers(data.pagination.total);
        if (data.stats) {
          setStats(data.stats);
        }
      } else {
        console.error('API call failed:', data);
        setUsers([]);
        setTotalPages(1);
        setTotalUsers(0);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
     // toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  // Handle suspend/activate user
  const handleSuspendUser = async (userId: string, role: string, suspend: boolean) => {
    try {
      setSuspending(true);
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          role,
          suspend
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to update user status');
      }

      // Update local state
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === userId 
            ? { 
                ...user, 
                is_suspended: suspend,
                suspended_at: suspend ? new Date().toISOString() : null,
                user_status: suspend ? 'inactive' : 'active'
              }
            : user
        )
      );

     // toast.success(suspend ? 'User suspended successfully' : 'User activated successfully');
      
      // Refresh users to ensure we have the latest data
      fetchUsers();
    } catch (error: any) {
      console.error('Failed to update user status:', error);
    //  toast.error(error.message || 'Failed to update user status');
    } finally {
      setSuspending(false);
    }
  };

  // Open suspend modal
  const openSuspendModal = (user: UserData, action: 'suspend' | 'activate') => {
    setSelectedUser(user);
    setModalAction(action);
    setModalOpen(true);
  };

  // Confirm suspend/activate
  const confirmSuspendAction = () => {
    if (!selectedUser) return;
    
    const isSuspend = modalAction === 'suspend';
    handleSuspendUser(selectedUser.id, selectedUser.role, isSuspend);
  };

  // View user details
  const handleViewUser = (userId: string) => {
    router.push(`/admin/users/${userId}`);
  };

  // Initial fetch and refetch on filter/pagination change
  useEffect(() => {
    if (isAuthenticated) {
      fetchUsers();
    }
  }, [isAuthenticated, currentPage, roleFilter]);

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        fetchUsers();
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  // Role badge styling
  const getRoleBadge = (role: string) => {
    const styles = {
      customer: 'bg-blue-100 text-blue-800',
      member: 'bg-purple-100 text-purple-800',
      driver: 'bg-green-100 text-green-800',
      admin: 'bg-red-100 text-red-800'
    };
    
    const roleNames = {
      customer: 'Customer',
      member: 'Member',
      driver: 'Driver',
      admin: 'Admin'
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[role as keyof typeof styles]}`}>
        {role === 'customer' && <User className="w-3 h-3 mr-1" />}
        {role === 'member' && <Users className="w-3 h-3 mr-1" />}
        {role === 'driver' && <Truck className="w-3 h-3 mr-1" />}
        {role === 'admin' && <Shield className="w-3 h-3 mr-1" />}
        {roleNames[role as keyof typeof roleNames]}
      </span>
    );
  };

  // Status badge styling for drivers
  const getStatusBadge = (status: string) => {
    const styles = {
      idle: 'bg-gray-100 text-gray-800',
      active: 'bg-green-100 text-green-800',
      delivering: 'bg-blue-100 text-blue-800',
      offline: 'bg-red-100 text-red-800'
    };
    
    const statusNames = {
      idle: 'Idle',
      active: 'Active',
      delivering: 'Delivering',
      offline: 'Offline'
    };

    const icons = {
      idle: <Clock className="w-3 h-3 mr-1" />,
      active: <CheckCircle className="w-3 h-3 mr-1" />,
      delivering: <Truck className="w-3 h-3 mr-1" />,
      offline: <XCircle className="w-3 h-3 mr-1" />
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status as keyof typeof styles]}`}>
        {icons[status as keyof typeof icons]}
        {statusNames[status as keyof typeof statusNames]}
      </span>
    );
  };

  // Suspension badge
  const getSuspensionBadge = (isSuspended: boolean, suspendedAt?: string | null) => {
    if (isSuspended) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <UserX className="w-3 h-3 mr-1" />
          Suspended
          {suspendedAt && (
            <span className="ml-1 text-xs text-red-600">
              ({new Date(suspendedAt).toLocaleDateString()})
            </span>
          )}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <UserCheck className="w-3 h-3 mr-1" />
        Active
      </span>
    );
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Pagination controls component
  const Pagination = () => {
    const renderPages = () => {
      const pages = [];
      let startPage = 1;
      let endPage = totalPages;

      if (totalPages > 5) {
        if (currentPage <= 3) {
          endPage = 5;
        } else if (currentPage >= totalPages - 2) {
          startPage = totalPages - 4;
        } else {
          startPage = currentPage - 2;
          endPage = currentPage + 2;
        }
      }

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
      return pages;
    };

    return (
      <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex flex-1 justify-between sm:hidden">
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1 || loading}
            className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages || loading}
            className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Next
          </button>
        </div>
        <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-700">
              Showing <span className="font-medium">{((currentPage - 1) * limit) + (totalUsers > 0 ? 1 : 0)}</span> to{' '}
              <span className="font-medium">{Math.min(currentPage * limit, totalUsers)}</span> of{' '}
              <span className="font-medium">{totalUsers}</span> users
            </p>
          </div>
          <div>
            <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1 || loading}
                className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
              >
                <span className="sr-only">Previous</span>
                <ChevronLeft className="h-5 w-5" />
              </button>
              {renderPages().map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  disabled={loading}
                  className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                    currentPage === pageNum
                      ? 'z-10 bg-indigo-600 text-white focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
                      : 'text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0'
                  } disabled:opacity-50`}
                >
                  {pageNum}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages || loading}
                className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
              >
                <span className="sr-only">Next</span>
                <ChevronRight className="h-5 w-5" />
              </button>
            </nav>
          </div>
        </div>
      </div>
    );
  };

  // Authentication check
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Please log in to access this page</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-10 bg-gray-50">
      {/* Suspend/Activate Modal */}
      <SuspendModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={confirmSuspendAction}
        user={selectedUser}
        action={modalAction}
      />

      <div>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Users Management</h1>
          <p className="mt-2 text-gray-600">
            Manage and view all users in the system including customers, members, drivers, and admins.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
          {/* Customers Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="shrink-0">
                <div className="bg-blue-100 p-3 rounded-lg">
                  <User className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Customers</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.total_customers || 0}</p>
              </div>
            </div>
          </div>

          {/* Members Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="shrink-0">
                <div className="bg-purple-100 p-3 rounded-lg">
                  <Users className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Members</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.total_members || 0}</p>
              </div>
            </div>
          </div>

          {/* Drivers Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="shrink-0">
                <div className="bg-green-100 p-3 rounded-lg">
                  <Truck className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Drivers</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.total_drivers || 0}</p>
              </div>
            </div>
          </div>

          {/* Suspended Users Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="shrink-0">
                <div className="bg-red-100 p-3 rounded-lg">
                  <UserX className="h-6 w-6 text-red-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Suspended Users</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {users.filter(user => user.is_suspended).length || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow mb-6 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email, or phone..."
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Filter className="h-5 w-5 text-gray-400" />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="all">All Users</option>
                  <option value="customer">Customers</option>
                  <option value="member">Members</option>
                  <option value="driver">Drivers</option>
                </select>
              </div>

              <button
                onClick={fetchUsers}
                disabled={loading}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Users Table (Desktop View) */}
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {search || roleFilter !== 'all' ? 'Try changing your filters or search term.' : 'No users in the system yet.'}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        User
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Contact
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Statistics
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Joined
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr 
                        key={user.id} 
                        className={`hover:bg-gray-50 ${user.is_suspended ? 'bg-red-50' : ''}`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="shrink-0 h-10 w-10">
                              <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                                user.is_suspended ? 'bg-red-100' : 'bg-gray-200'
                              }`}>
                                <span className={`font-medium ${
                                  user.is_suspended ? 'text-red-600' : 'text-gray-600'
                                }`}>
                                  {user.name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                            </div>
                            <div className="ml-4">
                              <div className="flex items-center space-x-2">
                                <div className="text-sm font-medium text-gray-900">{user.name}</div>
                                {user.is_suspended && (
                                  <UserX className="h-4 w-4 text-red-500" />
                                )}
                              </div>
                              <div className="text-sm text-gray-500">{user.email}</div>
                              <div className="mt-2">
                                {getRoleBadge(user.role)}
                                {user.status && (
                                  <span className="ml-2">
                                    {getStatusBadge(user.status)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getSuspensionBadge(user.is_suspended || false, user.suspended_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 space-y-1">
                            {user.email && (
                              <div className="flex items-center">
                                <Mail className="h-4 w-4 mr-2 text-gray-400" />
                                <span className="truncate max-w-xs">{user.email}</span>
                              </div>
                            )}
                            {user.phone_number && (
                              <div className="flex items-center">
                                <Phone className="h-4 w-4 mr-2 text-gray-400" />
                                <span>{user.phone_number}</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm">
                            <div className="flex items-center space-x-4">
                              <div className="flex items-center">
                                <ShoppingBag className="h-4 w-4 mr-1 text-gray-400" />
                                <span className="font-medium">{user.statistics.total_orders}</span>
                                <span className="text-gray-500 ml-1">orders</span>
                              </div>
                              {user.statistics.delivered_count !== undefined && (
                                <div className="flex items-center">
                                  <CheckCircle className="h-4 w-4 mr-1 text-green-400" />
                                  <span className="font-medium text-green-600">{user.statistics.delivered_count}</span>
                                  <span className="text-gray-500 ml-1">delivered</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                            {formatDate(user.created_at)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <ActionMenu
                            user={user}
                            onView={() => handleViewUser(user.id)}
                            onSuspend={() => openSuspendModal(user, 'suspend')}
                            onActivate={() => openSuspendModal(user, 'activate')}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination />
            </>
          )}
        </div>
      </div>
    </div>
  );
}