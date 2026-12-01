import React, { useState, useEffect, useCallback } from 'react';
import {
  Store,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Users,
  ShieldCheck,
  CheckCircle,
  XCircle,
  RefreshCw,
  Edit2,
  X,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { adminRestaurantService } from '../../services/adminRestaurantService';
import { useToast } from '../../context/ToastContext';

export default function AdminRestaurants() {
  const { showToast } = useToast();
  const [restaurants, setRestaurants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Staff Modal
  const [selectedRestoForStaff, setSelectedRestoForStaff] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('RESTAURANT_MANAGER');
  const [isProvisioningStaff, setIsProvisioningStaff] = useState(false);

  // Create Restaurant Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRestoName, setNewRestoName] = useState('');
  const [newRestoSlug, setNewRestoSlug] = useState('');
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [newRestoPhone, setNewRestoPhone] = useState('');
  const [newRestoEmail, setNewRestoEmail] = useState('');
  const [newRestoPassword, setNewRestoPassword] = useState('');
  const [newRestoDistrict, setNewRestoDistrict] = useState('Kathmandu');
  const [newRestoAddress, setNewRestoAddress] = useState('');
  const [newRestoLat, setNewRestoLat] = useState('27.7172');
  const [newRestoLng, setNewRestoLng] = useState('85.3240');
  const [newRestoRadius, setNewRestoRadius] = useState('10.0');
  const [newRestoDeliveryCharge, setNewRestoDeliveryCharge] = useState('0');
  const [formErrors, setFormErrors] = useState({});
  const [isCreatingResto, setIsCreatingResto] = useState(false);

  const fetchRestaurants = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await adminRestaurantService.getRestaurants();
      setRestaurants(data);
    } catch (err) {
      showToast(err.message || 'Failed to fetch restaurants', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  // Open Staff Modal and load staff
  const handleOpenStaffModal = async (resto) => {
    setSelectedRestoForStaff(resto);
    setIsLoadingStaff(true);
    try {
      const staff = await adminRestaurantService.getStaff(resto.id);
      setStaffList(staff);
    } catch (err) {
      showToast(err.message || 'Failed to load restaurant staff', 'error');
    } finally {
      setIsLoadingStaff(false);
    }
  };

  const handleProvisionStaffSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRestoForStaff) return;
    setIsProvisioningStaff(true);
    try {
      await adminRestaurantService.provisionStaff(selectedRestoForStaff.id, {
        email: newStaffEmail.trim(),
        phone: newStaffPhone.trim(),
        password: newStaffPassword,
        role: newStaffRole,
      });
      showToast(`${newStaffRole} account provisioned successfully`, 'success');
      setNewStaffEmail('');
      setNewStaffPhone('');
      setNewStaffPassword('');
      // Reload staff list
      const staff = await adminRestaurantService.getStaff(selectedRestoForStaff.id);
      setStaffList(staff);
    } catch (err) {
      showToast(err.message || 'Failed to provision staff', 'error');
    } finally {
      setIsProvisioningStaff(false);
    }
  };

  const slugify = (text) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (val) => {
    setNewRestoName(val);
    if (!isSlugManuallyEdited) {
      setNewRestoSlug(slugify(val));
    }
    if (formErrors.name) {
      setFormErrors((prev) => ({ ...prev, name: undefined }));
    }
  };

  const handleSlugChange = (val) => {
    setIsSlugManuallyEdited(true);
    setNewRestoSlug(val.toLowerCase().trim());
    if (formErrors.slug) {
      setFormErrors((prev) => ({ ...prev, slug: undefined }));
    }
  };

  const handleCreateRestaurantSubmit = async (e) => {
    e.preventDefault();
    if (isCreatingResto) return;

    setFormErrors({});
    const errors = {};

    const trimmedName = newRestoName.trim();
    const finalSlug = (newRestoSlug.trim() || slugify(trimmedName)).toLowerCase();
    const trimmedPhone = newRestoPhone.trim();
    const trimmedEmail = newRestoEmail.trim().toLowerCase();
    const trimmedDistrict = newRestoDistrict.trim();
    const trimmedAddress = newRestoAddress.trim();
    const trimmedPassword = newRestoPassword.trim();
    const parsedLat = parseFloat(newRestoLat);
    const parsedLng = parseFloat(newRestoLng);
    const parsedRadius = parseFloat(newRestoRadius);
    const parsedDeliveryCharge = parseFloat(newRestoDeliveryCharge) || 0;

    if (!trimmedName) errors.name = 'Restaurant name is required';
    if (!finalSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(finalSlug)) {
      errors.slug = 'Slug must contain only lowercase letters, numbers, and hyphens (e.g. kathmandu-grill)';
    }
    if (!trimmedPhone || trimmedPhone.length < 7) {
      errors.phone = 'Phone number must be at least 7 characters';
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Valid owner email address is required';
    }
    if (!trimmedPassword || trimmedPassword.length < 8) {
      errors.password = 'Owner password is required (minimum 8 characters)';
    }
    if (!trimmedDistrict) errors.district = 'District is required';
    if (!trimmedAddress) errors.addressLine = 'Address line is required';
    if (isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      errors.latitude = 'Latitude must be between -90 and 90';
    }
    if (isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      errors.longitude = 'Longitude must be between -180 and 180';
    }
    if (isNaN(parsedRadius) || parsedRadius <= 0 || parsedRadius > 100) {
      errors.maxDeliveryRadiusKm = 'Max delivery radius must be between 0.1 and 100 km';
    }
    if (isNaN(parsedDeliveryCharge) || parsedDeliveryCharge < 0) {
      errors.deliveryCharge = 'Delivery charge must be non-negative';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      showToast('Please fix the validation errors in the form', 'error');
      return;
    }

    setIsCreatingResto(true);
    try {
      await adminRestaurantService.createRestaurant({
        name: trimmedName,
        slug: finalSlug,
        phone: trimmedPhone,
        email: trimmedEmail,
        district: trimmedDistrict,
        addressLine: trimmedAddress,
        latitude: parsedLat,
        longitude: parsedLng,
        maxDeliveryRadiusKm: parsedRadius,
        deliveryCharge: parsedDeliveryCharge,
        deliveryEnabled: true,
        isActive: true,
        password: trimmedPassword,
      });

      showToast('Restaurant & Owner account created! Owner can now login.', 'success');
      setIsCreateModalOpen(false);
      setNewRestoName('');
      setNewRestoSlug('');
      setIsSlugManuallyEdited(false);
      setNewRestoPhone('');
      setNewRestoEmail('');
      setNewRestoPassword('');
      setNewRestoAddress('');
      setNewRestoDeliveryCharge('0');
      setFormErrors({});
      await fetchRestaurants();
    } catch (err) {
      if (Array.isArray(err.details)) {
        const errMap = {};
        for (const issue of err.details) {
          const field = issue.path?.[0];
          if (field) errMap[field] = issue.message;
        }
        setFormErrors(errMap);
      }
      showToast(err.message || 'Failed to create restaurant', 'error');
    } finally {
      setIsCreatingResto(false);
    }
  };

  const filteredRestaurants = restaurants.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.name?.toLowerCase().includes(q) ||
      r.district?.toLowerCase().includes(q) ||
      r.addressLine?.toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout
      title="Restaurant & Staff Management"
      subtitle="Configure partner kitchens, geofences, and manage authorized restaurant personnel."
    >
      <div className="space-y-6">
        {/* Top Control Bar */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search kitchens by name, district, address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20 focus:border-[#FF6500]"
            />
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={fetchRestaurants}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-sm disabled:opacity-50"
            >
              <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#FF6500] hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition-all flex items-center space-x-1.5"
            >
              <Plus size={15} />
              <span>Add Restaurant</span>
            </button>
          </div>
        </div>

        {/* Restaurants Directory */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Partner Kitchens Directory ({filteredRestaurants.length})
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Configured kitchens servicing multi-restaurant checkout
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="py-20 text-center text-xs text-slate-400">Loading restaurants...</div>
          ) : filteredRestaurants.length === 0 ? (
            <div className="py-20 text-center space-y-3 border-dashed rounded-2xl mx-6 my-6 border border-slate-200">
              <Store size={32} className="mx-auto text-slate-400" />
              <h4 className="text-sm font-bold text-slate-800">No Restaurants Found</h4>
              <p className="text-xs text-slate-400">No restaurant records match your query.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">Restaurant</th>
                    <th className="py-3 px-5">Contact Details</th>
                    <th className="py-3 px-5">Location & District</th>
                    <th className="py-3 px-5">Delivery Radius</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRestaurants.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900 text-sm">{r.name}</div>
                        <span className="text-[11px] text-slate-400 font-mono">ID: {r.id?.slice(0, 8)}...</span>
                      </td>
                      <td className="py-3.5 px-5 space-y-0.5 text-[11px]">
                        <div className="flex items-center space-x-1.5 text-slate-700">
                          <Phone size={12} className="text-slate-400" />
                          <span>{r.phone}</span>
                        </div>
                        <div className="flex items-center space-x-1.5 text-slate-500">
                          <Mail size={12} className="text-slate-400" />
                          <span>{r.email}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 text-[11px]">
                        <div className="font-bold text-slate-800">{r.district}</div>
                        <div className="text-slate-400 truncate max-w-[200px]">{r.addressLine}</div>
                      </td>
                      <td className="py-3.5 px-5 font-bold text-slate-800">
                        {r.maxDeliveryRadiusKm} km
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            r.isActive !== false
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {r.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleOpenStaffModal(r)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-[11px] transition-colors"
                        >
                          <Users size={12} className="inline mr-1" />
                          <span>Staff</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Staff Management Modal */}
      {selectedRestoForStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 space-y-6 max-h-[90vh] overflow-y-auto animate-scaleUp">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Staff Accounts — {selectedRestoForStaff.name}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Manage restaurant owners and operational managers
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRestoForStaff(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Existing Staff List */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                Current Provisioned Personnel ({staffList.length})
              </h4>
              {isLoadingStaff ? (
                <div className="py-6 text-center text-xs text-slate-400">Loading staff accounts...</div>
              ) : staffList.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                  No staff accounts provisioned for this restaurant yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {staffList.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800 block">{s.email}</span>
                        <span className="text-[11px] text-slate-400">{s.phone}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-bold text-[10px] text-slate-700">
                        {s.role}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Provision New Staff Form */}
            <form onSubmit={handleProvisionStaffSubmit} className="space-y-3 pt-3 border-t border-slate-100 text-xs">
              <h4 className="font-black uppercase text-slate-500 text-[11px]">
                Provision New Staff Account
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="staff@restaurant.com"
                    value={newStaffEmail}
                    onChange={(e) => setNewStaffEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone (+977...) *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+9779800000000"
                    value={newStaffPhone}
                    onChange={(e) => setNewStaffPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Temporary Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Min 8 chars, 1 uppercase & number"
                    value={newStaffPassword}
                    onChange={(e) => setNewStaffPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Role *</label>
                  <select
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="RESTAURANT_MANAGER">RESTAURANT_MANAGER</option>
                    <option value="RESTAURANT_OWNER">RESTAURANT_OWNER</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isProvisioningStaff}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs disabled:opacity-50"
                >
                  {isProvisioningStaff ? 'Provisioning...' : 'Provision Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Restaurant Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-scaleUp">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-black text-slate-900">Add New Partner Restaurant</h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRestaurantSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Restaurant Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kathmandu Grill & Bar"
                  value={newRestoName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  disabled={isCreatingResto}
                  className={`w-full px-3 py-2 rounded-xl border ${formErrors.name ? 'border-red-400 bg-red-50/20' : 'border-slate-200'} focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20`}
                />
                {formErrors.name && (
                  <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.name}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">Restaurant Slug *</label>
                  <span className="text-[10px] text-slate-400 font-mono">Lowercase, hyphens only</span>
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. kathmandu-grill"
                  value={newRestoSlug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  disabled={isCreatingResto}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${formErrors.slug ? 'border-red-400 bg-red-50/20' : 'border-slate-200'} focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20`}
                />
                {formErrors.slug && (
                  <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.slug}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Restaurant Phone *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+977 9800000000"
                    value={newRestoPhone}
                    onChange={(e) => {
                      setNewRestoPhone(e.target.value);
                      if (formErrors.phone) setFormErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    disabled={isCreatingResto}
                    className={`w-full px-3 py-2 rounded-xl border ${formErrors.phone ? 'border-red-400 bg-red-50/20' : 'border-slate-200'}`}
                  />
                  {formErrors.phone && (
                    <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.phone}</p>
                  )}
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Owner Email (Login ID) *</label>
                  <input
                    type="email"
                    required
                    placeholder="owner@restaurant.com"
                    value={newRestoEmail}
                    onChange={(e) => {
                      setNewRestoEmail(e.target.value);
                      if (formErrors.email) setFormErrors((p) => ({ ...p, email: undefined }));
                    }}
                    disabled={isCreatingResto}
                    className={`w-full px-3 py-2 rounded-xl border ${formErrors.email ? 'border-red-400 bg-red-50/20' : 'border-slate-200'}`}
                  />
                  {formErrors.email && (
                    <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">Owner Login Password *</label>
                  <span className="text-[10px] text-slate-400">Min 8 characters</span>
                </div>
                <input
                  type="password"
                  required
                  placeholder="Set owner password to login"
                  value={newRestoPassword}
                  onChange={(e) => {
                    setNewRestoPassword(e.target.value);
                    if (formErrors.password) setFormErrors((p) => ({ ...p, password: undefined }));
                  }}
                  disabled={isCreatingResto}
                  className={`w-full px-3 py-2 rounded-xl border ${formErrors.password ? 'border-red-400 bg-red-50/20' : 'border-slate-200'} focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20`}
                />
                {formErrors.password && (
                  <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.password}</p>
                )}
                <p className="text-[11px] text-slate-400 mt-1">
                  The restaurant owner will use this email and password to log in at <span className="font-semibold text-slate-600">/login</span> to manage their kitchen operations.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">District *</label>
                  <input
                    type="text"
                    required
                    value={newRestoDistrict}
                    onChange={(e) => {
                      setNewRestoDistrict(e.target.value);
                      if (formErrors.district) setFormErrors((p) => ({ ...p, district: undefined }));
                    }}
                    disabled={isCreatingResto}
                    className={`w-full px-3 py-2 rounded-xl border ${formErrors.district ? 'border-red-400 bg-red-50/20' : 'border-slate-200'}`}
                  />
                  {formErrors.district && (
                    <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.district}</p>
                  )}
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Delivery Radius (km) *</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={newRestoRadius}
                    onChange={(e) => {
                      setNewRestoRadius(e.target.value);
                      if (formErrors.maxDeliveryRadiusKm) setFormErrors((p) => ({ ...p, maxDeliveryRadiusKm: undefined }));
                    }}
                    disabled={isCreatingResto}
                    className={`w-full px-3 py-2 rounded-xl border ${formErrors.maxDeliveryRadiusKm ? 'border-red-400 bg-red-50/20' : 'border-slate-200'}`}
                  />
                  {formErrors.maxDeliveryRadiusKm && (
                    <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.maxDeliveryRadiusKm}</p>
                  )}
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Delivery Fee (Rs.)</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={newRestoDeliveryCharge}
                    onChange={(e) => {
                      setNewRestoDeliveryCharge(e.target.value);
                      if (formErrors.deliveryCharge) setFormErrors((p) => ({ ...p, deliveryCharge: undefined }));
                    }}
                    disabled={isCreatingResto}
                    className={`w-full px-3 py-2 rounded-xl border ${formErrors.deliveryCharge ? 'border-red-400 bg-red-50/20' : 'border-slate-200'}`}
                  />
                  {formErrors.deliveryCharge && (
                    <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.deliveryCharge}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Address Line *</label>
                <input
                  type="text"
                  required
                  placeholder="Street / Landmark, City"
                  value={newRestoAddress}
                  onChange={(e) => {
                    setNewRestoAddress(e.target.value);
                    if (formErrors.addressLine) setFormErrors((p) => ({ ...p, addressLine: undefined }));
                  }}
                  disabled={isCreatingResto}
                  className={`w-full px-3 py-2 rounded-xl border ${formErrors.addressLine ? 'border-red-400 bg-red-50/20' : 'border-slate-200'}`}
                />
                {formErrors.addressLine && (
                  <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.addressLine}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Latitude</label>
                  <input
                    type="text"
                    value={newRestoLat}
                    onChange={(e) => {
                      setNewRestoLat(e.target.value);
                      if (formErrors.latitude) setFormErrors((p) => ({ ...p, latitude: undefined }));
                    }}
                    disabled={isCreatingResto}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${formErrors.latitude ? 'border-red-400 bg-red-50/20' : 'border-slate-200'}`}
                  />
                  {formErrors.latitude && (
                    <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.latitude}</p>
                  )}
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Longitude</label>
                  <input
                    type="text"
                    value={newRestoLng}
                    onChange={(e) => {
                      setNewRestoLng(e.target.value);
                      if (formErrors.longitude) setFormErrors((p) => ({ ...p, longitude: undefined }));
                    }}
                    disabled={isCreatingResto}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${formErrors.longitude ? 'border-red-400 bg-red-50/20' : 'border-slate-200'}`}
                  />
                  {formErrors.longitude && (
                    <p className="text-[11px] text-red-500 font-semibold mt-1">{formErrors.longitude}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setFormErrors({});
                  }}
                  disabled={isCreatingResto}
                  className="px-3 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingResto}
                  className="px-4 py-2 rounded-xl bg-[#FF6500] hover:bg-[#e05800] text-white font-bold transition-all shadow-md shadow-orange-500/20 disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {isCreatingResto ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      <span>Creating Kitchen...</span>
                    </>
                  ) : (
                    <span>Create Kitchen</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

