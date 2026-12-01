import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, 
  Navigation, 
  Search, 
  CheckCircle, 
  AlertCircle, 
  Compass, 
  WifiOff, 
  RefreshCw, 
  Info, 
  ArrowLeft,
  Building2,
  Sliders,
  Check
} from 'lucide-react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import RestaurantLayout from '../../components/restaurant/RestaurantLayout';
import { useRestaurant } from '../../context/RestaurantContext';
import { useToast } from '../../context/ToastContext';

// Default central coordinates for Nepal (Kathmandu valley)
const DEFAULT_NEPAL_LAT = 27.7172;
const DEFAULT_NEPAL_LNG = 85.3240;

export default function RestaurantLocation() {
  const { restaurantProfile, updateRestaurantProfile, loadRestaurantProfile } = useRestaurant();
  const { showToast } = useToast();

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const tileLayerRef = useRef(null);

  // Form & Coordinate state
  const [latitude, setLatitude] = useState(DEFAULT_NEPAL_LAT);
  const [longitude, setLongitude] = useState(DEFAULT_NEPAL_LNG);
  const [addressLine, setAddressLine] = useState('');
  const [district, setDistrict] = useState('Kathmandu');
  const [maxDeliveryRadiusKm, setMaxDeliveryRadiusKm] = useState('10');
  const [deliveryCharge, setDeliveryCharge] = useState('0');

  // Search & Geocoding state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Browser Geolocation state
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState(null);

  // Network & Tile status
  const [isMapOffline, setIsMapOffline] = useState(!navigator.onLine);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize from restaurant profile
  useEffect(() => {
    if (restaurantProfile) {
      const lat = Number(restaurantProfile.latitude);
      const lng = Number(restaurantProfile.longitude);
      if (Number.isFinite(lat) && lat >= -90 && lat <= 90) setLatitude(lat);
      if (Number.isFinite(lng) && lng >= -180 && lng <= 180) setLongitude(lng);
      setAddressLine(restaurantProfile.addressLine || '');
      setDistrict(restaurantProfile.district || 'Kathmandu');
      setMaxDeliveryRadiusKm(String(restaurantProfile.maxDeliveryRadiusKm ?? 10));
      setDeliveryCharge(String(restaurantProfile.deliveryCharge ?? 0));
    }
  }, [restaurantProfile]);

  // Network online/offline event listeners
  useEffect(() => {
    const handleOnline = () => {
      setIsMapOffline(false);
      if (tileLayerRef.current) {
        tileLayerRef.current.redraw();
      }
    };
    const handleOffline = () => {
      setIsMapOffline(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [latitude, longitude],
        zoom: 14,
        zoomControl: false,
      });

      const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      });

      // Handle tile loading errors gracefully (e.g. offline, DNS block)
      tileLayer.on('tileerror', () => {
        setIsMapOffline(true);
      });

      tileLayer.addTo(map);
      tileLayerRef.current = tileLayer;

      L.control.zoom({ position: 'topright' }).addTo(map);

      // Custom Restaurant Pin Icon
      const kitchenPinIcon = L.divIcon({
        className: 'restaurant-map-pin',
        html: `
          <div style="position: relative; display: flex; align-items: center; justify-content: center; transform: translate(-50%, -100%);">
            <div style="background-color: #059669; color: white; width: 38px; height: 38px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(5,150,105,0.45); border: 2.5px solid white;">
              <span style="transform: rotate(45deg); font-size: 18px;">🍳</span>
            </div>
          </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([latitude, longitude], {
        icon: kitchenPinIcon,
        draggable: true,
      }).addTo(map);

      // Drag event
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const newLat = Number(pos.lat.toFixed(6));
        const newLng = Number(pos.lng.toFixed(6));
        setLatitude(newLat);
        setLongitude(newLng);
      });

      // Click on map to position pin
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        const newLat = Number(lat.toFixed(6));
        const newLng = Number(lng.toFixed(6));
        marker.setLatLng([newLat, newLng]);
        setLatitude(newLat);
        setLongitude(newLng);
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;

      setTimeout(() => {
        map.invalidateSize();
      }, 250);
    }

    return () => {
      // Map instance preserved across renders
    };
  }, []);

  // Sync marker position when latitude/longitude states change
  useEffect(() => {
    if (markerRef.current && mapInstanceRef.current) {
      const pos = markerRef.current.getLatLng();
      if (Math.abs(pos.lat - latitude) > 0.00001 || Math.abs(pos.lng - longitude) > 0.00001) {
        markerRef.current.setLatLng([latitude, longitude]);
        mapInstanceRef.current.panTo([latitude, longitude], { animate: true });
      }
    }
  }, [latitude, longitude]);

  // Browser Geolocation API Handler
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocatingGps(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingGps(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));

        setLatitude(lat);
        setLongitude(lng);

        if (markerRef.current && mapInstanceRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapInstanceRef.current.setView([lat, lng], 15, { animate: true });
        }

        showToast('Located kitchen via device GPS', 'success');
      },
      (err) => {
        setIsLocatingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Location permission was denied in your browser. Please click on the map or enter coordinates manually.');
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsError('Physical GPS position is unavailable on your device. Please use the map or enter coordinates manually.');
        } else if (err.code === err.TIMEOUT) {
          setGpsError('Location request timed out. Please try again or select your location on the map.');
        } else {
          setGpsError('Unable to detect physical location. Please click on the map or enter coordinates manually.');
        }
      },
      { timeout: 9000, enableHighAccuracy: true }
    );
  };

  // Address Search via Geocoding Provider
  const handleAddressSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    if (!navigator.onLine) {
      setSearchError('Address search requires an internet connection. Please enter coordinates manually below.');
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    setSearchResults([]);

    try {
      const endpoint = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        searchQuery.trim()
      )}&addressdetails=1&limit=5&countrycodes=np`;
      
      const res = await fetch(endpoint, {
        headers: { 'Accept-Language': 'en' }
      });

      if (!res.ok) throw new Error('Geocoding service unavailable');
      const data = await res.json();

      if (!data || data.length === 0) {
        setSearchError('No addresses found for that query in Nepal. Try a broader landmark or city name.');
      } else {
        setSearchResults(data);
      }
    } catch (err) {
      setSearchError('Address search service is unreachable. You can position the pin directly on the map or type coordinates.');
    } finally {
      setIsSearching(false);
    }
  };

  // Select Search Result
  const handleSelectSearchResult = (result) => {
    const lat = Number(parseFloat(result.lat).toFixed(6));
    const lng = Number(parseFloat(result.lon).toFixed(6));

    setLatitude(lat);
    setLongitude(lng);

    // Populate address and district if available
    const addr = result.address || {};
    const detectedDistrict = addr.state_district || addr.county || addr.city || addr.town || 'Kathmandu';
    setDistrict(detectedDistrict);

    if (result.display_name) {
      setAddressLine(result.display_name.split(',').slice(0, 3).join(',').trim());
    }

    if (markerRef.current && mapInstanceRef.current) {
      markerRef.current.setLatLng([lat, lng]);
      mapInstanceRef.current.setView([lat, lng], 16, { animate: true });
    }

    setSearchResults([]);
    setSearchQuery('');
    showToast(`Map centered to ${result.display_name.split(',')[0]}`, 'info');
  };

  // Form Submit & Location Save
  const handleSaveLocation = async (e) => {
    e.preventDefault();

    const latNum = parseFloat(latitude);
    const lngNum = parseFloat(longitude);
    const radiusNum = parseFloat(maxDeliveryRadiusKm);
    const chargeNum = parseFloat(deliveryCharge);

    // Validation
    if (isNaN(latNum) || latNum < -90 || latNum > 90) {
      showToast('Latitude must be a valid number between -90 and 90 degrees.', 'error');
      return;
    }

    if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      showToast('Longitude must be a valid number between -180 and 180 degrees.', 'error');
      return;
    }

    if (!addressLine.trim()) {
      showToast('Please specify a physical street address for the restaurant kitchen.', 'error');
      return;
    }

    if (!district.trim()) {
      showToast('Please specify the district/municipality for delivery zoning.', 'error');
      return;
    }

    if (isNaN(radiusNum) || radiusNum <= 0 || radiusNum > 50) {
      showToast('Max delivery radius must be between 0.5 and 50 km.', 'error');
      return;
    }

    if (isNaN(chargeNum) || chargeNum < 0) {
      showToast('Delivery charge must be a non-negative number.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateRestaurantProfile({
        latitude: latNum,
        longitude: lngNum,
        addressLine: addressLine.trim(),
        district: district.trim(),
        maxDeliveryRadiusKm: radiusNum,
        deliveryCharge: chargeNum,
      });

      await loadRestaurantProfile();
      showToast('Restaurant kitchen location and geofence saved successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save restaurant location', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <RestaurantLayout
      title="Restaurant Physical Location & Geofence"
      subtitle="Configure real-world kitchen coordinates, doorstep dispatch address, and delivery zone boundaries."
    >
      <div className="max-w-6xl space-y-6 pb-12">
        
        {/* DISCLAIMER / CLARIFICATION BANNER */}
        <div className="bg-emerald-50/80 border border-emerald-200/90 rounded-3xl p-5 shadow-xs flex items-start space-x-3.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Building2 size={20} />
          </div>
          <div className="space-y-1 text-xs text-emerald-950">
            <h4 className="font-extrabold text-sm text-emerald-900">
              Commercial Kitchen Dispatch Location
            </h4>
            <p className="leading-relaxed font-medium text-emerald-800">
              This setting defines the <strong>physical commercial kitchen coordinates</strong> of <strong>{restaurantProfile?.name || 'your restaurant'}</strong>. Customers use this location to calculate delivery fees, geofence radius serviceability, and arrival times. <strong>This is strictly your restaurant dispatch point, NOT your personal residential home address.</strong>
            </p>
          </div>
        </div>

        {/* MAP & ADDRESS SEARCH CONTAINER */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
          
          {/* SEARCH BAR & GPS LOCATE BUTTON */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <form onSubmit={handleAddressSearch} className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search Nepal locality or landmark (e.g. Thamel, Pulchowk, Pokhara Lakeside)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-24 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <button
                type="submit"
                disabled={isSearching}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {isSearching ? 'Searching...' : 'Search'}
              </button>
            </form>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={isLocatingGps}
              className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center space-x-2 shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Navigation size={15} className={isLocatingGps ? 'animate-spin' : ''} />
              <span>{isLocatingGps ? 'Querying GPS...' : 'Use My Current Location'}</span>
            </button>
          </div>

          {/* Search Error Notice */}
          {searchError && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center space-x-2">
              <AlertCircle size={15} className="text-amber-600 shrink-0" />
              <span>{searchError}</span>
            </div>
          )}

          {/* GPS Error Notice */}
          {gpsError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
              <AlertCircle size={15} className="text-rose-600 shrink-0" />
              <span>{gpsError}</span>
            </div>
          )}

          {/* Search Results Dropdown List */}
          {searchResults.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden divide-y divide-slate-100 text-xs animate-fadeIn">
              <div className="px-4 py-2 bg-slate-50 font-bold text-[11px] text-slate-500">
                Select Matching Nepal Locality ({searchResults.length} results)
              </div>
              {searchResults.map((result, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectSearchResult(result)}
                  className="w-full text-left p-3 hover:bg-emerald-50/60 transition-colors flex items-start space-x-2 cursor-pointer"
                >
                  <MapPin size={15} className="text-emerald-600 mt-0.5 shrink-0" />
                  <span className="font-medium text-slate-800 line-clamp-2">
                    {result.display_name}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Offline Map Warning Pill (Does not destroy coordinates) */}
          {isMapOffline && (
            <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-300 text-amber-900 text-xs flex items-start space-x-2.5">
              <WifiOff size={16} className="text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-extrabold block">Map Imagery Offline</span>
                <span className="text-[11px] text-amber-800 leading-normal block font-medium">
                  OpenStreetMap tiles cannot be loaded because your network connection is offline. <strong>Your saved pin and coordinates are fully preserved.</strong> You can continue editing your address and coordinates manually below.
                </span>
              </div>
            </div>
          )}

          {/* INTERACTIVE LEAFLET MAP CONTAINER */}
          <div className="relative w-full h-80 sm:h-96 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-inner group">
            <div ref={mapContainerRef} className="w-full h-full z-10" />

            {/* Coordinates Floating Badge */}
            <div className="absolute bottom-3 left-3 z-20 bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 shadow-md flex items-center space-x-1.5">
              <MapPin size={13} className="text-emerald-600" />
              <span>{latitude.toFixed(6)}, {longitude.toFixed(6)}</span>
            </div>

            {/* Instruction Floating Badge */}
            <div className="absolute top-3 left-3 z-20 bg-slate-900/80 backdrop-blur-xs text-white text-[11px] px-3 py-1 rounded-xl shadow-md pointer-events-none font-medium">
              Drag pin or click map to position kitchen
            </div>
          </div>
        </div>

        {/* MANUAL COORDINATES & DISPATCH ADDRESS FORM */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h4 className="font-extrabold text-slate-900 text-base">
                Physical Kitchen Address & Geofence Details
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Ensure coordinates match the physical entrance where delivery riders pick up orders.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
              Manual Fallback Supported
            </span>
          </div>

          <form onSubmit={handleSaveLocation} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              
              {/* Latitude */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Latitude (Deg N) *
                </label>
                <input
                  type="number"
                  step="0.000001"
                  min="-90"
                  max="90"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Nepal range: ~26.3° to 30.5°</span>
              </div>

              {/* Longitude */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Longitude (Deg E) *
                </label>
                <input
                  type="number"
                  step="0.000001"
                  min="-180"
                  max="180"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Nepal range: ~80.0° to 88.2°</span>
              </div>

              {/* District */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  District / Municipality *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kathmandu, Lalitpur, Pokhara"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Delivery regional authority</span>
              </div>

              {/* Physical Street Address */}
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Physical Dispatch Address (Street, Ward, Landmark) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. House 42, Thamel Marg, Ward 26, Near Garden of Dreams"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* Max Delivery Radius */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Max Delivery Geofence (KM) *
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="50"
                  required
                  value={maxDeliveryRadiusKm}
                  onChange={(e) => setMaxDeliveryRadiusKm(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Orders beyond this radius are blocked</span>
              </div>

              {/* Delivery Charge */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Base Delivery Charge (NPR)
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  required
                  value={deliveryCharge}
                  onChange={(e) => setDeliveryCharge(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">0 for free delivery</span>
              </div>

            </div>

            {/* ACTIONS BAR */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <Link
                to="/restaurant/profile"
                className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center space-x-1.5"
              >
                <ArrowLeft size={14} />
                <span>Back to Restaurant Profile</span>
              </Link>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle size={15} />
                <span>{isSubmitting ? 'Saving Location...' : 'Save Restaurant Location'}</span>
              </button>
            </div>
          </form>
        </div>

      </div>
    </RestaurantLayout>
  );
}

