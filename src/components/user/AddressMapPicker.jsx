import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, Compass } from 'lucide-react';

// Kathmandu valley default coordinates
const DEFAULT_LAT = 27.7172;
const DEFAULT_LNG = 85.3240;

export default function AddressMapPicker({
  latitude,
  longitude,
  onChange,
  height = '240px',
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);

  // Normalize current coordinates
  const currentLat = Number.isFinite(Number(latitude)) ? Number(latitude) : DEFAULT_LAT;
  const currentLng = Number.isFinite(Number(longitude)) ? Number(longitude) : DEFAULT_LNG;

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize Leaflet map if not already present
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [currentLat, currentLng],
        zoom: 14,
        zoomControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      L.control.zoom({ position: 'topright' }).addTo(map);

      // Custom Pin Icon
      const pinIcon = L.divIcon({
        className: 'custom-address-pin',
        html: `
          <div style="position: relative; display: flex; align-items: center; justify-content: center; transform: translate(-50%, -100%);">
            <div style="background-color: #FF6500; color: white; width: 34px; height: 34px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(255,101,0,0.4); border: 2px solid white;">
              <span style="transform: rotate(45deg); font-size: 16px;">📍</span>
            </div>
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [0, 0],
      });

      // Add draggable marker
      const marker = L.marker([currentLat, currentLng], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        if (onChange) {
          onChange({
            latitude: Number(pos.lat.toFixed(6)),
            longitude: Number(pos.lng.toFixed(6)),
          });
        }
      });

      // Click on map to move marker
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        if (onChange) {
          onChange({
            latitude: Number(lat.toFixed(6)),
            longitude: Number(lng.toFixed(6)),
          });
        }
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;

      // Invalidate size once rendered into DOM
      setTimeout(() => {
        map.invalidateSize();
      }, 200);
    }

    return () => {
      // Map cleanup happens if component is unmounted
    };
  }, []);

  // Update marker position when latitude/longitude props change from outside
  useEffect(() => {
    if (markerRef.current && mapInstanceRef.current) {
      const pos = markerRef.current.getLatLng();
      if (
        Math.abs(pos.lat - currentLat) > 0.00001 ||
        Math.abs(pos.lng - currentLng) > 0.00001
      ) {
        markerRef.current.setLatLng([currentLat, currentLng]);
        mapInstanceRef.current.panTo([currentLat, currentLng], { animate: true });
      }
    }
  }, [currentLat, currentLng]);

  // Request browser geolocation
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));

        if (markerRef.current && mapInstanceRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapInstanceRef.current.setView([lat, lng], 15, { animate: true });
        }

        if (onChange) {
          onChange({ latitude: lat, longitude: lng });
        }
      },
      (err) => {
        setIsLocating(false);
        setLocationError('Unable to detect location. Please click the map to select.');
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <label className="font-bold text-slate-700 flex items-center gap-1.5">
          <Compass size={14} className="text-[#FF6500]" />
          <span>Pin Location on Map</span>
          <span className="text-red-500 font-bold">*</span>
        </label>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isLocating}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6500] hover:text-[#e05800] disabled:opacity-50 cursor-pointer"
        >
          <Navigation size={12} className={isLocating ? 'animate-spin' : ''} />
          <span>{isLocating ? 'Locating...' : 'Use My GPS'}</span>
        </button>
      </div>

      {/* Map Container */}
      <div
        className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100"
        style={{ height }}
      >
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Coordinates Pill */}
        <div className="absolute bottom-2 left-2 z-20 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-slate-200 text-[10px] font-mono text-slate-700 shadow-sm flex items-center gap-1">
          <MapPin size={11} className="text-[#FF6500]" />
          <span>
            {currentLat.toFixed(4)}, {currentLng.toFixed(4)}
          </span>
        </div>
      </div>

      {locationError && (
        <p className="text-[11px] text-amber-600 font-medium">{locationError}</p>
      )}

      <p className="text-[10px] text-slate-400">
        Click or drag the orange pin to set your exact delivery doorstep coordinates.
      </p>
    </div>
  );
}

