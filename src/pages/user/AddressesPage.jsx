import React, { useState } from 'react';
import { 
  MapPin, 
  Home as HomeIcon, 
  Briefcase, 
  Plus, 
  Pencil, 
  Trash2, 
  Circle,
  X,
  Check,
  AlertCircle,
  Loader2,
  RefreshCw,
  Compass
} from 'lucide-react';
import UserLayout from '../../components/user/UserLayout';
import { useUserApp } from '../../context/AppContext';
import DeleteAddressModal from '../../components/user/DeleteAddressModal';
import AddressMapPicker from '../../components/user/AddressMapPicker';

export default function AddressesPage() {
  const { 
    addresses, 
    isLoadingAddresses, 
    addressesError, 
    loadAddresses,
    addAddress, 
    editAddress, 
    deleteAddress, 
    setDefaultAddress,
    isMutatingAddress
  } = useUserApp();
  
  // Form State
  const [editingId, setEditingId] = useState(null);
  const [addressLine, setAddressLine] = useState('');
  const [district, setDistrict] = useState('Kathmandu');
  const [landmark, setLandmark] = useState('');
  const [latitude, setLatitude] = useState(27.7172);
  const [longitude, setLongitude] = useState(85.3240);
  const [isDefaultForm, setIsDefaultForm] = useState(false);

  // Form Submission State
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete modal state
  const [deletingAddress, setDeletingAddress] = useState(null);

  const startEdit = (item) => {
    setEditingId(item.id);
    setAddressLine(item.addressLine || '');
    setDistrict(item.district || 'Kathmandu');
    setLandmark(item.landmark || item.note || '');
    setLatitude(Number(item.latitude || 27.7172));
    setLongitude(Number(item.longitude || 85.3240));
    setIsDefaultForm(Boolean(item.isDefault));
    setFormError(null);

    // Scroll smoothly to form on mobile
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditingId(null);
    setAddressLine('');
    setDistrict('Kathmandu');
    setLandmark('');
    setLatitude(27.7172);
    setLongitude(85.3240);
    setIsDefaultForm(false);
    setFormError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    // Client-side validation against backend constraints
    if (!addressLine.trim() || addressLine.trim().length < 3) {
      setFormError('Address line must be at least 3 characters long');
      return;
    }
    if (!district.trim() || district.trim().length < 2) {
      setFormError('District must be at least 2 characters long');
      return;
    }
    if (!Number.isFinite(Number(latitude)) || Number(latitude) < -90 || Number(latitude) > 90) {
      setFormError('Please select a valid latitude between -90 and 90');
      return;
    }
    if (!Number.isFinite(Number(longitude)) || Number(longitude) < -180 || Number(longitude) > 180) {
      setFormError('Please select a valid longitude between -180 and 180');
      return;
    }

    const payload = {
      addressLine: addressLine.trim(),
      district: district.trim(),
      latitude: Number(latitude),
      longitude: Number(longitude),
      landmark: landmark.trim() ? landmark.trim() : null,
      isDefault: Boolean(isDefaultForm),
    };

    setIsSubmitting(true);
    try {
      if (editingId) {
        await editAddress(editingId, payload);
      } else {
        await addAddress(payload);
      }
      resetForm();
    } catch (err) {
      setFormError(err.message || 'Failed to save address. Please check the inputs.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAddressIcon = (landmarkText, addressText) => {
    const combined = `${landmarkText || ''} ${addressText || ''}`.toLowerCase();
    if (combined.includes('office') || combined.includes('work') || combined.includes('corp')) {
      return <Briefcase size={20} className="text-slate-600" />;
    }
    return <HomeIcon size={20} className="text-[#FF6500]" />;
  };

  return (
    <UserLayout searchPlaceholder="Search for food, restaurants, or cuisines...">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Main Content Area (8 Columns) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-orange-100 text-[#FF6500] flex items-center justify-center shrink-0">
                <MapPin size={22} />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  My Addresses
                </h1>
                <p className="text-slate-500 text-sm mt-0.5 font-medium">
                  Authoritative delivery locations for fast and accurate order dispatch.
                </p>
              </div>
            </div>

            <button
              onClick={loadAddresses}
              disabled={isLoadingAddresses}
              title="Refresh addresses from server"
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RefreshCw size={16} className={isLoadingAddresses ? 'animate-spin text-[#FF6500]' : ''} />
            </button>
          </div>

          {/* Error Banner */}
          {addressesError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between text-xs text-rose-700">
              <div className="flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{addressesError}</span>
              </div>
              <button
                onClick={loadAddresses}
                className="font-bold underline hover:text-rose-900"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading Skeletons */}
          {isLoadingAddresses && addresses.length === 0 && (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xs animate-pulse">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-slate-200 rounded-2xl shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-1/3" />
                      <div className="h-3 bg-slate-200 rounded w-2/3" />
                      <div className="h-3 bg-slate-100 rounded w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!isLoadingAddresses && addresses.length === 0 && (
            <div className="text-center py-12 px-6 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-50 text-[#FF6500] flex items-center justify-center">
                <Compass size={28} />
              </div>
              <h3 className="text-lg font-extrabold text-slate-800">
                No delivery addresses saved yet
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Pin your doorstep on the map using the form on the right to save your delivery location.
              </p>
            </div>
          )}

          {/* Address Cards List */}
          <div className="space-y-4">
            {addresses.map((item) => {
              const isDefault = item.isDefault;

              return (
                <div
                  key={item.id}
                  onClick={() => setDefaultAddress(item.id)}
                  className={`
                    relative bg-white rounded-3xl p-5 sm:p-6 border transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md
                    ${isDefault 
                      ? 'border-[#FF6500] bg-[#FFFDFB] ring-2 ring-orange-100' 
                      : 'border-slate-100 hover:border-slate-200'}
                  `}
                >
                  <div className="flex items-start justify-between gap-4">
                    
                    {/* Left Icon & Details */}
                    <div className="flex items-start space-x-4">
                      <div className={`
                        w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 mt-0.5
                        ${isDefault ? 'bg-orange-100/80' : 'bg-slate-100'}
                      `}>
                        {getAddressIcon(item.landmark, item.addressLine)}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-3">
                          {isDefault && (
                            <span className="bg-[#FF6500] text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                              Default
                            </span>
                          )}
                          <h3 className="font-extrabold text-slate-900 text-base">
                            {item.addressLine}
                          </h3>
                        </div>

                        <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                          <span>District: {item.district}</span>
                          {item.landmark && (
                            <span className="text-slate-400"> • Landmark: {item.landmark}</span>
                          )}
                        </p>

                        {/* Coordinates Display */}
                        <div className="flex items-center gap-2 pt-1 text-[11px] font-mono text-slate-500">
                          <MapPin size={12} className="text-[#FF6500] shrink-0" />
                          <span>
                            {Number(item.latitude).toFixed(4)}, {Number(item.longitude).toFixed(4)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right Actions & Radio Indicator */}
                    <div className="flex items-center space-x-4 shrink-0">
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(item);
                        }}
                        className="flex items-center space-x-1 text-slate-400 hover:text-slate-700 text-xs font-semibold p-1 cursor-pointer"
                      >
                        <Pencil size={14} />
                        <span className="hidden sm:inline">Edit</span>
                      </button>

                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingAddress(item);
                        }}
                        className="flex items-center space-x-1 text-slate-400 hover:text-rose-600 text-xs font-semibold p-1 cursor-pointer"
                      >
                        <Trash2 size={14} />
                        <span className="hidden sm:inline">Delete</span>
                      </button>

                      {/* Select Default Indicator */}
                      <div className="pl-2">
                        {isDefault ? (
                          <div className="w-5 h-5 rounded-full border-2 border-[#FF6500] flex items-center justify-center">
                            <div className="w-2.5 h-2.5 rounded-full bg-[#FF6500]"></div>
                          </div>
                        ) : (
                          <Circle size={20} className="text-slate-300" />
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>

          {/* Promotional / Info Section */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                <MapPin size={28} className="text-[#FF6500]" />
              </div>
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm">
                  Precision Doorstep Delivery
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Our dispatch engine uses your exact GPS coordinates to match serviceable restaurants within delivery radius.
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <p className="text-sm font-serif italic text-slate-900 font-bold">
                FoodBari <br />
                <span className="text-[#FF6500] font-sans not-italic">Fast & Accurate 🛵</span>
              </p>
            </div>
          </div>

        </div>

        {/* Right Sidebar: Add / Edit Address Form Panel (4 Columns) */}
        <div className="lg:col-span-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5 sticky top-24">
            
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-[#FF6500] text-white flex items-center justify-center">
                  {editingId ? <Pencil size={16} /> : <Plus size={18} />}
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {editingId ? 'Edit Address' : 'Add New Address'}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    {editingId ? 'Update your saved delivery address.' : 'Save a precise location for quick checkout.'}
                  </p>
                </div>
              </div>

              {editingId && (
                <button 
                  type="button" 
                  onClick={resetForm} 
                  className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  title="Cancel editing"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Form Error Banner */}
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Address Line */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Address Line <span className="text-red-500">*</span>
                  <span className="text-slate-400 font-normal"> (House No., Street, Area)</span>
                </label>
                <input
                  type="text"
                  required
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="e.g. House 42, Main Road, New Baneshwor"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#FF6500] focus:bg-white transition-all"
                />
              </div>

              {/* District & Landmark */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    District <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Kathmandu"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#FF6500] focus:bg-white transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Landmark <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g. Near Nepal Bank"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#FF6500] focus:bg-white transition-all"
                  />
                </div>
              </div>

              {/* Leaflet Map Coordinate Picker */}
              <AddressMapPicker
                latitude={latitude}
                longitude={longitude}
                onChange={({ latitude: newLat, longitude: newLng }) => {
                  setLatitude(newLat);
                  setLongitude(newLng);
                }}
                height="220px"
              />

              {/* Set Default Checkbox */}
              <label className="flex items-center space-x-2 text-xs font-medium cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isDefaultForm}
                  onChange={(e) => setIsDefaultForm(e.target.checked)}
                  className="w-4 h-4 text-[#FF6500] rounded accent-[#FF6500]"
                />
                <span className="text-slate-700 font-semibold">Set as default delivery address</span>
              </label>

              {/* Save Address Button */}
              <button
                type="submit"
                disabled={isSubmitting || isMutatingAddress}
                className="w-full bg-[#FF6500] hover:bg-[#e05800] disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{editingId ? 'Updating Address...' : 'Saving Address...'}</span>
                  </>
                ) : (
                  <>
                    <MapPin size={16} />
                    <span>{editingId ? 'Update Address' : 'Save Address'}</span>
                  </>
                )}
              </button>

            </form>

          </div>
        </div>

      </div>

      {/* Delete Address Confirmation Modal */}
      {deletingAddress && (
        <DeleteAddressModal
          address={deletingAddress}
          onConfirm={deleteAddress}
          onClose={() => setDeletingAddress(null)}
        />
      )}
    </UserLayout>
  );
}
