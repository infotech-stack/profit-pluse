'use client';

import { useRouter } from 'next/navigation';
import { 
  FiUser, FiPhone, FiTruck, FiMapPin, FiShield, FiCamera, 
  FiSave, FiLogOut, FiEdit3,
} from 'react-icons/fi';
import { useDriverDashboard } from '@/src/hooks/useDriverDashboard';
import { InputField } from '@/app/components/ui/input-field';
import { LoadingState } from '@/app/components/common/loadingState';

// Minimalist Detail Row Component
const InfoRow = ({ label, value }: { label: string, value: any }) => (
  <div className="flex flex-col py-3 border-b border-slate-50 last:border-0">
    <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">{label}</span>
    <span className="text-sm font-bold text-slate-800 mt-1">{value || '-'}</span>
  </div>
);

export default function DriverProfilePage() {
  const router = useRouter();
  const {
    driverProfile, profileLoading, isEditingProfile, editForm, savingProfile,
    handleLogout, setIsEditingProfile, setEditForm, updateDriverProfile,
    uploadImage, getVehicleTypeLabel,
  } = useDriverDashboard();

  if (profileLoading) return <LoadingState message="Loading Profile..." fullScreen />;
  if (!driverProfile) return null;

  const handleCancel = () => {
    setIsEditingProfile(false);
    setEditForm({ 
      name: driverProfile.name, 
      vehicle_type: driverProfile.vehicle_type, 
      vehicle_number: driverProfile.vehicle_number || '', 
      driver_license_no: driverProfile.driver_license_no || '',
      address_line1: driverProfile.address_line1 || '',
      address_line2: driverProfile.address_line2 || '',
      city: driverProfile.city || '',
      state: driverProfile.state || '',
      pincode: driverProfile.pincode || '',
      country: driverProfile.country || '',
      password: '', confirmPassword: ''
    });
  };

  return (
    <div className="min-h-screen max-w-6xl mx-auto bg-slate-50 font-sans pb-12">
      <div className="pt-6 px-4 sm:px-6">
        <h1 className="text-3xl font-bold text-black tracking-tight mb-2">Driver Profile</h1>
        <p className="text-slate-600">Manage your personal information and documents</p>
      </div>

      <main className="  px-4 sm:px-6  relative z-20">
        {/* Unified Card Container */}
        <div className="bg-white rounded-3xl shadow-2xl shadow-slate-200/50 border border-slate-100 overflow-hidden mt-6">
          
          {/* Profile Header Section */}
          <div className="p-8 flex flex-col md:flex-row items-start md:items-center gap-8 border-b border-slate-100 bg-slate-50/40">
            <div className="relative group shrink-0">
              <div className="h-28 w-28 rounded-full p-1 bg-white ring-4 ring-emerald-50 shadow-lg overflow-hidden">
                <img src={driverProfile.profile_image || "https://ui-avatars.com/api/?name=Driver"} alt="Profile" className="h-full w-full object-cover rounded-full"/>
              </div>
              {isEditingProfile && (
                <label className="absolute bottom-1 right-1 h-9 w-9 bg-emerald-600 text-white rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:bg-emerald-700 transition-all">
                  <FiCamera className="h-4 w-4" />
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadImage('profile', e.target.files[0])} />
                </label>
              )}
            </div>
            
            <div className="flex-1 w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">{driverProfile.name}</h2>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">Active Status</span>
                    <span className="text-sm text-slate-500 font-medium flex items-center"><FiPhone className="mr-1.5 text-slate-400"/> {driverProfile.phone}</span>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex gap-3">
                  {isEditingProfile ? (
                    <>
                      <button onClick={handleCancel} className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-200 text-sm font-bold transition-colors">Cancel</button>
                      <button onClick={updateDriverProfile} disabled={savingProfile} className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 hover:shadow-emerald-300 transition-all text-sm font-bold flex items-center">
                        {savingProfile ? <span className="animate-spin mr-2">●</span> : <FiSave className="mr-2"/>} Save Changes
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => setIsEditingProfile(true)} className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 hover:border-emerald-200 transition-all text-sm font-bold flex items-center shadow-sm">
                        <FiEdit3 className="mr-2" /> Edit Profile
                      </button>
                      <button onClick={handleLogout} className="px-5 py-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all text-sm font-bold flex items-center">
                        <FiLogOut className="mr-2" /> Logout
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Content Grid */}
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12">
            
            {/* Column 1: Personal & Vehicle */}
            <div className="space-y-6">
              <h3 className="flex items-center text-sm font-bold text-emerald-900 uppercase tracking-wider border-b border-slate-100 pb-3">
                <FiUser className="mr-2 text-emerald-600"/> Personal & Vehicle Info
              </h3>
              
              <div className="space-y-4">
                {isEditingProfile ? (
                  <div className="space-y-5">
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Full Name</label>
                        <InputField value={editForm.name} onChange={(v) => setEditForm(p => ({...p, name: v}))} placeholder="Name" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Vehicle Type</label>
                            <div className="relative">
                                <FiTruck className="absolute left-3 top-3.5 text-slate-400 z-10" />
                                <select className="w-full pl-9 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none appearance-none transition-all font-medium"
                                value={editForm.vehicle_type} onChange={(e) => setEditForm(p => ({...p, vehicle_type: e.target.value as any}))}>
                                <option value="bike/scooter">Bike</option><option value="van">Van</option><option value="car">Car</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Vehicle No.</label>
                            <InputField value={editForm.vehicle_number} onChange={(v) => setEditForm(p => ({...p, vehicle_number: v}))} placeholder="MH-00" />
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">License No.</label>
                        <InputField value={editForm.driver_license_no} onChange={(v) => setEditForm(p => ({...p, driver_license_no: v}))} placeholder="License No" />
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-100 space-y-1">
                    <InfoRow label="Full Name" value={driverProfile.name} />
                    <InfoRow label="Vehicle Type" value={getVehicleTypeLabel(driverProfile.vehicle_type)} />
                    <InfoRow label="Vehicle Number" value={driverProfile.vehicle_number} />
                    <InfoRow label="License Number" value={driverProfile.driver_license_no} />
                  </div>
                )}
              </div>
            </div>

            {/* Column 2: Address */}
            <div className="space-y-6">
              <h3 className="flex items-center text-sm font-bold text-emerald-900 uppercase tracking-wider border-b border-slate-100 pb-3">
                <FiMapPin className="mr-2 text-emerald-600"/> Address Details
              </h3>
              
              <div className="space-y-4">
                {isEditingProfile ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Address Line 1</label>
                      <InputField value={editForm.address_line1} onChange={(v) => setEditForm(p => ({...p, address_line1: v}))} placeholder="Flat/Building" />
                    </div>
                    <div className="col-span-2">
                      <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Address Line 2</label>
                      <InputField value={editForm.address_line2} onChange={(v) => setEditForm(p => ({...p, address_line2: v}))} placeholder="Street/Area" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">City</label>
                      <InputField value={editForm.city} onChange={(v) => setEditForm(p => ({...p, city: v}))} placeholder="City" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">State</label>
                      <InputField value={editForm.state} onChange={(v) => setEditForm(p => ({...p, state: v}))} placeholder="State" />
                    </div>
                    <div>
                       <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Pincode</label>
                       <InputField value={editForm.pincode} onChange={(v) => setEditForm(p => ({...p, pincode: v}))} placeholder="123456" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Country</label>
                      <InputField value={editForm.country} onChange={(v) => setEditForm(p => ({...p, country: v}))} placeholder="Country" />
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50/50 rounded-2xl p-6 border border-slate-100 space-y-1">
                    <InfoRow label="Address" value={`${driverProfile.address_line1 || ''}, ${driverProfile.address_line2 || ''}`} />
                    <div className="grid grid-cols-2 gap-4">
                      <InfoRow label="City" value={driverProfile.city} />
                      <InfoRow label="State" value={driverProfile.state} />
                      <InfoRow label="Pincode" value={driverProfile.pincode} />
                      <InfoRow label="Country" value={driverProfile.country} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Row: License Document (Full Width) */}
            <div className="col-span-1 md:col-span-2 pt-6 border-t border-slate-100">
              <div className="flex justify-between items-end mb-4">
                <div>
                    <h3 className="flex items-center text-sm font-bold text-emerald-900 uppercase tracking-wider">
                    <FiShield className="mr-2 text-emerald-600"/> License Document
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">Official driving license scan</p>
                </div>
                {isEditingProfile && (
                  <label className="text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer transition-colors bg-emerald-50 px-3 py-1 rounded-lg">
                    Change Document
                    <input type="file" className="hidden" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadImage('license', e.target.files[0])} />
                  </label>
                )}
              </div>
              
              <div className="h-48 md:h-64 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative hover:border-emerald-200 transition-colors">
                {driverProfile.license_image ? (
                   <img src={driverProfile.license_image} alt="License" className="w-full h-full object-contain p-2" />
                ) : (
                   <div className="text-center text-slate-400">
                     <FiShield className="h-10 w-10 mx-auto mb-2 opacity-30"/>
                     <span className="text-sm font-medium">No Document Uploaded</span>
                   </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}