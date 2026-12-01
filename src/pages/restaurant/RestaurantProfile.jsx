import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Store, 
  Phone, 
  Mail, 
  MapPin, 
  Shield, 
  CheckCircle, 
  Clock, 
  Camera, 
  Image as ImageIcon, 
  Trash2, 
  RefreshCw, 
  UploadCloud, 
  AlertCircle,
  Eye,
  Bike,
  Star,
  Sparkles,
  Info,
  Compass,
  Navigation
} from 'lucide-react';
import RestaurantLayout from '../../components/restaurant/RestaurantLayout';
import { useRestaurant } from '../../context/RestaurantContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function RestaurantProfile() {
  const { 
    restaurantProfile, 
    role, 
    restaurantId, 
    updateRestaurantProfile, 
    uploadLogo, 
    removeLogo, 
    uploadCover, 
    removeCover,
    loadRestaurantProfile
  } = useRestaurant();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const logoInputRef = useRef(null);
  const coverInputRef = useRef(null);

  // Operational Metadata Form State
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [maxDeliveryRadiusKm, setMaxDeliveryRadiusKm] = useState('10');
  const [deliveryCharge, setDeliveryCharge] = useState('0');
  const [deliveryEnabled, setDeliveryEnabled] = useState(true);

  // Loading & Upload Progress States
  const [isUpdatingMetadata, setIsUpdatingMetadata] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isRemovingLogo, setIsRemovingLogo] = useState(false);
  const [isRemovingCover, setIsRemovingCover] = useState(false);

  // Sync state when restaurantProfile changes
  useEffect(() => {
    if (restaurantProfile) {
      setPhone(restaurantProfile.phone || '');
      setDistrict(restaurantProfile.district || 'Kathmandu');
      setAddressLine(restaurantProfile.addressLine || '');
      setMaxDeliveryRadiusKm(String(restaurantProfile.maxDeliveryRadiusKm ?? 10));
      setDeliveryCharge(String(restaurantProfile.deliveryCharge ?? 0));
      setDeliveryEnabled(restaurantProfile.deliveryEnabled !== false);
    }
  }, [restaurantProfile]);

  // Handle Logo Upload
  const handleLogoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Only JPG, PNG, and WebP images are allowed.', 'error');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size exceeds 5MB limit.', 'error');
      e.target.value = '';
      return;
    }

    setIsUploadingLogo(true);
    try {
      await uploadLogo(file);
    } catch (err) {
      // Error toast already displayed in RestaurantContext
    } finally {
      setIsUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  // Handle Logo Removal
  const handleRemoveLogo = async () => {
    if (!window.confirm('Are you sure you want to remove your restaurant logo?')) return;
    setIsRemovingLogo(true);
    try {
      await removeLogo();
    } catch (err) {
      // Handled
    } finally {
      setIsRemovingLogo(false);
    }
  };

  // Handle Cover Banner Upload
  const handleCoverFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Only JPG, PNG, and WebP images are allowed.', 'error');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Banner size exceeds 5MB limit.', 'error');
      e.target.value = '';
      return;
    }

    setIsUploadingCover(true);
    try {
      await uploadCover(file);
    } catch (err) {
      // Handled
    } finally {
      setIsUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  // Handle Cover Removal
  const handleRemoveCover = async () => {
    if (!window.confirm('Are you sure you want to remove your restaurant cover banner?')) return;
    setIsRemovingCover(true);
    try {
      await removeCover();
    } catch (err) {
      // Handled
    } finally {
      setIsRemovingCover(false);
    }
  };

  // Handle Metadata Form Save
  const handleSaveMetadata = async (e) => {
    e.preventDefault();
    const radius = parseFloat(maxDeliveryRadiusKm);
    const charge = parseFloat(deliveryCharge);

    if (isNaN(radius) || radius <= 0) {
      showToast('Please enter a valid delivery radius in km', 'error');
      return;
    }

    if (isNaN(charge) || charge < 0) {
      showToast('Please enter a valid delivery charge', 'error');
      return;
    }

    setIsUpdatingMetadata(true);
    try {
      await updateRestaurantProfile({
        phone: phone.trim(),
        district: district.trim(),
        addressLine: addressLine.trim(),
        maxDeliveryRadiusKm: radius,
        deliveryCharge: charge,
        deliveryEnabled,
      });
    } catch (err) {
      // Handled
    } finally {
      setIsUpdatingMetadata(false);
    }
  };

  return (
    <RestaurantLayout
      title="Restaurant Profile & Branding"
      subtitle="Manage your brand assets, cover photography, contact details, and customer storefront presence."
    >
      <div className="max-w-6xl space-y-8 pb-12">
        
        {/* TOP STATUS BAR */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-2xl shrink-0">
              {restaurantProfile?.logoUrl ? (
                <img 
                  src={restaurantProfile.logoUrl} 
                  alt={restaurantProfile.name} 
                  className="w-full h-full object-cover rounded-2xl" 
                />
              ) : (
                <Store size={28} />
              )}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-xl font-black text-slate-900">
                  {restaurantProfile?.name || 'Restaurant Tenant'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                  Verified Kitchen
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Tenant ID: {restaurantId}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <span
              className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center space-x-1.5 ${
                restaurantProfile?.isActive !== false
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${restaurantProfile?.isActive !== false ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span>{restaurantProfile?.isActive !== false ? 'Kitchen Active & Open' : 'Kitchen Offline'}</span>
            </span>
          </div>
        </div>

        {/* BRANDING ASSETS & LIVE PREVIEW (2-COLUMN GRID) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT: Branding Upload Controls (7 Columns) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* 16:9 Cover Banner Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2">
                  <ImageIcon size={18} className="text-emerald-600" />
                  <h4 className="font-extrabold text-slate-900 text-sm">Cover Banner Photo</h4>
                </div>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  16:9 Aspect Ratio
                </span>
              </div>

              <p className="text-xs text-slate-500">
                This wide banner is displayed at the top of your restaurant menu page and on customer search cards. Recommended resolution: <strong>1200 × 675 px</strong> (Max 5MB, JPG/PNG/WebP).
              </p>

              {/* Banner Preview Area */}
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 group">
                {restaurantProfile?.coverImageUrl ? (
                  <img
                    src={restaurantProfile.coverImageUrl}
                    alt="Cover banner preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-6 text-center space-y-2">
                    <UploadCloud size={32} className="text-slate-300" />
                    <span className="text-xs font-semibold">No cover banner uploaded yet</span>
                    <span className="text-[11px] text-slate-400">Default fallback image is shown to customers</span>
                  </div>
                )}

                {/* Overlay actions if image exists */}
                {restaurantProfile?.coverImageUrl && (
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={isUploadingCover}
                      className="px-3.5 py-2 rounded-xl bg-white text-slate-800 text-xs font-bold shadow-lg hover:bg-slate-50 flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Camera size={14} />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveCover}
                      disabled={isRemovingCover}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-lg hover:bg-rose-700 flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Trash2 size={14} />
                      <span>{isRemovingCover ? 'Removing...' : 'Remove'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Upload Controls */}
              <div className="flex items-center justify-between pt-1">
                <input
                  type="file"
                  ref={coverInputRef}
                  onChange={handleCoverFileChange}
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={isUploadingCover}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  <UploadCloud size={15} />
                  <span>
                    {isUploadingCover 
                      ? 'Uploading Banner...' 
                      : restaurantProfile?.coverImageUrl 
                      ? 'Change Cover Banner' 
                      : 'Upload Cover Banner'}
                  </span>
                </button>

                {restaurantProfile?.coverImageUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    disabled={isRemovingCover}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline px-2 py-1"
                  >
                    {isRemovingCover ? 'Removing...' : 'Remove Banner'}
                  </button>
                )}
              </div>
            </div>

            {/* Square Restaurant Logo Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2">
                  <Camera size={18} className="text-emerald-600" />
                  <h4 className="font-extrabold text-slate-900 text-sm">Restaurant Square Logo</h4>
                </div>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  1:1 Square Ratio
                </span>
              </div>

              <p className="text-xs text-slate-500">
                Your logo badge appears over your cover banner, in the mobile cart drawer, and on checkout summaries. Recommended resolution: <strong>400 × 400 px</strong> (Max 5MB, JPG/PNG/WebP).
              </p>

              <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6 pt-2">
                {/* Logo Preview */}
                <div className="w-28 h-28 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 relative group">
                  {restaurantProfile?.logoUrl ? (
                    <img
                      src={restaurantProfile.logoUrl}
                      alt="Logo preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-2 text-center">
                      <Store size={28} className="text-slate-300 mb-1" />
                      <span className="text-[10px] font-semibold">No Logo</span>
                    </div>
                  )}

                  {restaurantProfile?.logoUrl && (
                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={isUploadingLogo}
                        className="p-2 rounded-xl bg-white text-slate-800 shadow-md hover:bg-slate-50"
                        title="Replace Logo"
                      >
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Upload & Instructions */}
                <div className="space-y-3 flex-1">
                  <input
                    type="file"
                    ref={logoInputRef}
                    onChange={handleLogoFileChange}
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={isUploadingLogo}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
                    >
                      <UploadCloud size={15} />
                      <span>
                        {isUploadingLogo 
                          ? 'Uploading Logo...' 
                          : restaurantProfile?.logoUrl 
                          ? 'Change Logo' 
                          : 'Upload Logo'}
                      </span>
                    </button>

                    {restaurantProfile?.logoUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        disabled={isRemovingLogo}
                        className="px-3 py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-all"
                      >
                        {isRemovingLogo ? 'Removing...' : 'Remove'}
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-400 leading-normal">
                    Square PNG with transparent or solid background renders best on mobile screens.
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT: Live Customer Preview Card (5 Columns) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <Eye size={18} className="text-emerald-600" />
                <h4 className="font-extrabold text-slate-900 text-sm">Live Customer Storefront Preview</h4>
              </div>

              <p className="text-xs text-slate-500">
                This interactive card reflects how customers see your kitchen on the FoodBari browse and restaurant discovery catalog in real time:
              </p>

              {/* Render Preview Card */}
              <div className="bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden mt-4">
                {/* Simulated Cover */}
                <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                  <img
                    src={restaurantProfile?.coverImageUrl || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'}
                    alt="Customer preview cover"
                    className="w-full h-full object-cover"
                  />
                  
                  {/* Delivery Pill */}
                  <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-full text-[11px] font-bold text-slate-800 shadow-sm flex items-center gap-1">
                    <Bike size={12} className="text-[#FF6500]" />
                    <span>{Number(deliveryCharge) === 0 ? 'Free Delivery' : `Rs. ${deliveryCharge}`}</span>
                  </div>

                  {/* Rating Pill */}
                  <div className="absolute top-3 left-3 bg-black/75 backdrop-blur-xs text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                    <Star size={12} fill="#F59E0B" className="text-amber-400" />
                    <span>4.9</span>
                  </div>

                  {/* Overlapping Logo */}
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 z-10">
                    <div className="w-14 h-14 rounded-full bg-white border-2 border-[#FF6500] flex items-center justify-center shadow-md text-center p-0.5 overflow-hidden">
                      {restaurantProfile?.logoUrl ? (
                        <img 
                          src={restaurantProfile.logoUrl} 
                          alt="Customer preview logo" 
                          className="w-full h-full object-cover rounded-full" 
                        />
                      ) : (
                        <Store size={20} className="text-[#FF6500]" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="pt-8 pb-5 px-5 text-center space-y-2">
                  <h3 className="text-base font-extrabold text-slate-900">
                    {restaurantProfile?.name || 'Restaurant Tenant'}
                  </h3>
                  <div className="flex items-center justify-center text-xs text-slate-500 font-medium space-x-1">
                    <MapPin size={13} className="text-[#FF6500] shrink-0" />
                    <span>{addressLine ? `${addressLine}, ${district}` : `${district}, Nepal`}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    Serving hot, authentic dishes within a {maxDeliveryRadiusKm} km delivery radius.
                  </p>
                  <div className="pt-2">
                    <span className="w-full inline-block bg-[#FF6500] text-white font-bold py-2 rounded-xl text-xs shadow-sm">
                      View Menu
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-800 flex items-start space-x-2 mt-4">
                <Info size={16} className="shrink-0 text-amber-600 mt-0.5" />
                <span>
                  High-resolution photography improves customer click-through and average order volume by up to 35%.
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* RESTAURANT REAL LOCATION MANAGEMENT SECTION */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Compass size={22} />
              </div>
              <div>
                <h4 className="font-extrabold text-slate-900 text-base">
                  Restaurant Location & Interactive Map
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Set real-world physical kitchen coordinates, geocode address, and delivery boundary on the map.
                </p>
              </div>
            </div>

            <Link
              to="/restaurant/location"
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center space-x-2 shrink-0 cursor-pointer"
            >
              <MapPin size={14} className="text-emerald-400" />
              <span>Open Interactive Location Manager</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-slate-400 font-medium block">Dispatch Address</span>
              <span className="font-bold text-slate-800 text-xs block truncate">
                {restaurantProfile?.addressLine || 'Street address not set'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-slate-400 font-medium block">District / Zoning</span>
              <span className="font-bold text-slate-800 text-xs block">
                {restaurantProfile?.district || 'Kathmandu'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-slate-400 font-medium block">GPS Coordinates</span>
              <span className="font-mono font-bold text-emerald-700 text-xs block">
                {Number(restaurantProfile?.latitude ?? 27.7172).toFixed(4)}° N, {Number(restaurantProfile?.longitude ?? 85.3240).toFixed(4)}° E
              </span>
            </div>
          </div>
        </div>

        {/* OPERATIONAL METADATA FORM */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h4 className="font-extrabold text-slate-900 text-base">Operational & Delivery Metadata</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure dispatch geofencing, kitchen dispatch contact, and physical kitchen dispatch address.
            </p>
          </div>

          <form onSubmit={handleSaveMetadata} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              
              <div>
                <label className="block font-bold text-slate-700 mb-1">Contact Phone</label>
                <div className="relative">
                  <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="+977-98XXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">District / Municipality</label>
                <div className="relative">
                  <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="Kathmandu"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Max Delivery Geofence (KM)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="50"
                  required
                  value={maxDeliveryRadiusKm}
                  onChange={(e) => setMaxDeliveryRadiusKm(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Delivery Charge (NPR)</label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  required
                  value={deliveryCharge}
                  onChange={(e) => setDeliveryCharge(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Kitchen Physical Address</label>
                <input
                  type="text"
                  required
                  placeholder="Street, Ward, Landmark"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

            </div>

            <div className="flex items-center space-x-2 pt-2">
              <input
                type="checkbox"
                id="deliveryEnabledCheckbox"
                checked={deliveryEnabled}
                onChange={(e) => setDeliveryEnabled(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
              />
              <label htmlFor="deliveryEnabledCheckbox" className="text-xs font-bold text-slate-700 cursor-pointer">
                Kitchen is currently accepting delivery orders
              </label>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={isUpdatingMetadata}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle size={15} />
                <span>{isUpdatingMetadata ? 'Saving Metadata...' : 'Save Operational Details'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* STAFF PERMISSIONS & TENANT ISOLATION CARD */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="flex items-center space-x-2.5">
            <Shield size={20} className="text-emerald-600" />
            <h3 className="text-base font-extrabold text-slate-900">Your Operational Permissions</h3>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-900">Authenticated Staff Role:</span>
              <span className="px-2.5 py-0.5 rounded-full font-black text-[10px] bg-emerald-600 text-white uppercase">
                {role}
              </span>
            </div>
            <p className="text-emerald-800 leading-relaxed font-medium">
              You are logged in as <strong>{currentUser?.email}</strong>. As an authorized{' '}
              {role === 'RESTAURANT_OWNER' ? 'Restaurant Owner' : 'Restaurant Manager'}, you have permission to:
            </p>
            <ul className="list-disc list-inside space-y-1 text-emerald-900 font-medium pt-1">
              <li>Manage restaurant branding, 16:9 cover banner, and square logo badge.</li>
              <li>Add, update, and upload high-resolution dish photos to your menu items.</li>
              <li>Accept or reject incoming forwarded sub-orders.</li>
              <li>Advance cooking states: Start cooking, mark food ready for pickup.</li>
              <li>Update delivery progress to Out for Delivery and Delivered.</li>
              <li>Perform emergency cancellations with audited reasons.</li>
              <li>Manage menu categories and active dish catalog.</li>
            </ul>
          </div>
        </div>

      </div>
    </RestaurantLayout>
  );
}
