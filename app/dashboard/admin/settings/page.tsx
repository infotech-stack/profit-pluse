// components/AddAdminForm.tsx
'use client';

import { createNewAdmin, getAllAdmins, isAdmin, verifyEmailWithCode, resendVerificationEmail } from '@/src/lib/role-utils';
import { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import {
  UserPlus,
  Users,
  Shield,
  Mail,
  Check,
  ArrowRight,
  Loader2,
  RefreshCcw,
  ShieldAlert,
  Search,
} from 'lucide-react';

// --- Types ---
interface AdminFormData {
  email: string;
  password: string;
  full_name: string;
}

interface AdminProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  role: string;
  created_at: string;
  updated_at: string;
}

type ViewMode = 'create' | 'verification';

export default function AddAdminForm() {
  // --- State ---
  const [formData, setFormData] = useState<AdminFormData>({
    email: '',
    password: '',
    full_name: ''
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<{text: string; type: 'success' | 'error'} | null>(null);
  const [existingAdmins, setExistingAdmins] = useState<AdminProfile[]>([]);
  const [isUserAdmin, setIsUserAdmin] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<ViewMode>('create');
  const [verificationCode, setVerificationCode] = useState<string[]>(Array(6).fill(''));
  const [pendingAdminEmail, setPendingAdminEmail] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // --- Effects & Helpers ---
  useEffect(() => {
    checkAdminStatus();
    loadExistingAdmins();
  }, []);

  const checkAdminStatus = async (): Promise<void> => {
    const admin = await isAdmin();
    setIsUserAdmin(admin);
  };

  const loadExistingAdmins = async (): Promise<void> => {
    try {
      const admins = await getAllAdmins();
      setExistingAdmins(admins);
    } catch (error) {
      console.error('Error loading admins:', error);
    }
  };

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), type === 'error' ? 8000 : 5000);
  };

  // Filter admins based on search
  const filteredAdmins = existingAdmins.filter(admin =>
    admin.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    admin.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // --- Handlers ---
  const handleCreateAdmin = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!isUserAdmin) {
      showMessage('Access Denied: Only admins can create new admins', 'error');
      return;
    }
    setLoading(true);
    setMessage(null);

    try {
      await createNewAdmin(formData);
      showMessage('Invitation sent. Please verify the email.', 'success');
      setPendingAdminEmail(formData.email);
      setViewMode('verification');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      showMessage(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const code = verificationCode.join('');
    if (code.length !== 6) {
      showMessage('Please enter the full 6-digit code', 'error');
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      await verifyEmailWithCode(pendingAdminEmail, code);
      showMessage('Admin successfully verified and added to the team.', 'success');
      setFormData({ email: '', password: '', full_name: '' });
      setVerificationCode(Array(6).fill(''));
      setPendingAdminEmail('');
      setViewMode('create');
      await loadExistingAdmins();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      showMessage(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async (): Promise<void> => {
    setLoading(true);
    setMessage(null);
    try {
      await resendVerificationEmail(pendingAdminEmail);
      showMessage('Verification code sent again.', 'success');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      showMessage(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>, field: keyof AdminFormData): void => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleCodeChange = (value: string, index: number): void => {
    if (!/^\d?$/.test(value)) return;
    const newCode = [...verificationCode];
    newCode[index] = value;
    setVerificationCode(newCode);

    if (value && index < 5) {
      const nextInput = document.getElementById(`code-${index + 1}`);
      if (nextInput) (nextInput as HTMLInputElement).focus();
    }

    if (newCode.every(digit => digit !== '') && index === 5) {
      const form = document.getElementById('verification-form') as HTMLFormElement;
      if (form) form.requestSubmit();
    }
  };

  const handleCodeKeyDown = (e: React.KeyboardEvent, index: number): void => {
    if (e.key === 'Backspace' && !verificationCode[index] && index > 0) {
      const prevInput = document.getElementById(`code-${index - 1}`);
      if (prevInput) (prevInput as HTMLInputElement).focus();
    }
  };

  const getInitials = (name: string | null): string => {
    if (!name) return 'A';
    return name
      .split(' ')
      .map(part => part.charAt(0).toUpperCase())
      .join('')
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-gray-50/30 p-6 font-sans text-gray-900">
      <div className="max-w-7xl mx-auto">
        
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Team Management</h1>
              <p className="text-gray-500 mt-1">Manage administrators and their permissions</p>
            </div>
            
            {/* User Status Badge */}
            <div className="flex items-center gap-3 bg-white px-4 py-3 rounded-xl border border-gray-200 shadow-sm">
              <div className={`p-2 rounded-lg ${isUserAdmin ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                <Shield className={`w-4 h-4 ${isUserAdmin ? 'text-emerald-600' : 'text-amber-600'}`} />
              </div>
              <div className="text-sm">
                <span className="text-gray-500">Current Role: </span>
                <span className={`font-semibold ${isUserAdmin ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {isUserAdmin ? 'Super Admin' : 'Viewer'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Left Panel - Form */}
          <div className="lg:col-span-1 space-y-6">
            {/* Invite Admin Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-6 py-5 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-emerald-600" />
                  Invite Admin
                </h2>
              </div>

              {/* Notification */}
              {message && (
                <div className={`mx-6 mt-4 p-3 rounded-lg flex items-start gap-3 ${
                  message.type === 'success' 
                    ? 'bg-emerald-50 border border-emerald-200' 
                    : 'bg-rose-50 border border-rose-200'
                }`}>
                  <div className={`p-1 rounded-full ${
                    message.type === 'success' ? 'bg-emerald-100' : 'bg-rose-100'
                  }`}>
                    {message.type === 'success' ? 
                      <Check className="w-4 h-4 text-emerald-600" /> : 
                      <ShieldAlert className="w-4 h-4 text-rose-600" />
                    }
                  </div>
                  <p className={`text-sm flex-1 ${
                    message.type === 'success' ? 'text-emerald-800' : 'text-rose-800'
                  }`}>
                    {message.text}
                  </p>
                </div>
              )}

              <div className="p-6">
                {viewMode === 'create' ? (
                  /* Create Admin Form */
                  <form onSubmit={handleCreateAdmin} className="space-y-5">
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.full_name}
                          onChange={(e) => handleInputChange(e, 'full_name')}
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none"
                          placeholder="Enter full name"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-4 top-3.5 text-gray-400 w-5 h-5" />
                          <input
                            type="email"
                            required
                            value={formData.email}
                            onChange={(e) => handleInputChange(e, 'email')}
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none"
                            placeholder="admin@company.com"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Temporary Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={formData.password}
                          onChange={(e) => handleInputChange(e, 'password')}
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all outline-none"
                          placeholder="Enter temporary password"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-medium text-sm shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          Send Invitation
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  /* Verification Form */
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="text-center py-2">
                      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 mb-4">
                        <Mail className="w-7 h-7" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">Verify Email</h3>
                      <p className="text-gray-500 mt-2">
                        We sent a verification code to
                      </p>
                      <p className="font-medium text-gray-900 mt-1">{pendingAdminEmail}</p>
                    </div>

                    <form id="verification-form" onSubmit={handleVerification} className="space-y-6">
                      <div className="flex justify-center gap-3">
                        {verificationCode.map((digit, index) => (
                          <input
                            key={index}
                            id={`code-${index}`}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleCodeChange(e.target.value, index)}
                            onKeyDown={(e) => handleCodeKeyDown(e, index)}
                            className="w-12 h-14 text-center text-xl font-bold bg-white border border-gray-300 rounded-xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
                          />
                        ))}
                      </div>

                      <div className="space-y-3">
                        <button
                          type="submit"
                          disabled={loading || verificationCode.some(d => !d)}
                          className="w-full bg-gray-900 hover:bg-gray-800 text-white py-3.5 rounded-xl font-medium text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verify Code'}
                        </button>
                        
                        <div className="flex items-center justify-between pt-2">
                          <button
                            type="button"
                            onClick={() => setViewMode('create')}
                            className="text-sm text-gray-500 hover:text-gray-700 font-medium px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            Back
                          </button>
                          <button
                            type="button"
                            onClick={handleResendVerification}
                            disabled={loading}
                            className="text-sm text-amber-600 hover:text-amber-700 font-medium flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-amber-50 transition-colors"
                          >
                            <RefreshCcw className="w-4 h-4" />
                            Resend Code
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Panel - Admin List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              {/* Table Header */}
              <div className="px-6 py-5 border-b border-gray-100">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Users className="w-6 h-6 text-gray-400" />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Administrators</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {filteredAdmins.length} of {existingAdmins.length} team members
                      </p>
                    </div>
                  </div>
                  
                  {/* Search Bar */}
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="Search admins..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm placeholder-gray-400 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Admin Table */}
              <div className="overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Administrator
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Joined Date
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredAdmins.length > 0 ? (
                      filteredAdmins.map((admin) => (
                        <tr 
                          key={admin.id} 
                          className="hover:bg-gray-50/50 transition-colors group"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-emerald-50 to-amber-50 flex items-center justify-center text-gray-600 font-semibold text-sm border border-gray-200">
                                {getInitials(admin.full_name)}
                              </div>
                              <div>
                                <div className="font-medium text-gray-900">
                                  {admin.full_name || 'Unnamed Admin'}
                                </div>
                                <div className="text-sm text-gray-500 mt-0.5">
                                  {admin.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                              <Shield className="w-3 h-3" />
                              {admin.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {new Date(admin.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div>
                              Active
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center">
                          <div className="flex flex-col items-center justify-center text-gray-400">
                            <Users className="w-12 h-12 mb-3 opacity-40" />
                            <p className="text-sm font-medium">No administrators found</p>
                            <p className="text-sm mt-1">
                              {searchTerm ? 'Try adjusting your search' : 'Invite the first administrator'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}