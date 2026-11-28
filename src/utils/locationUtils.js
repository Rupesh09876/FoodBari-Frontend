const EARTH_RADIUS_KM = 6371.0;

/**
 * Calculates the great-circle distance between two coordinates in kilometers
 * using the Haversine formula, matching backend calculation.
 *
 * @param {number} lat1 Latitude of point 1 in degrees
 * @param {number} lon1 Longitude of point 1 in degrees
 * @param {number} lat2 Latitude of point 2 in degrees
 * @param {number} lon2 Longitude of point 2 in degrees
 * @returns {number|null} Distance in kilometers, or null if coordinates are missing/invalid
 */
export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);

  if (!Number.isFinite(nLat1) || !Number.isFinite(nLon1) || !Number.isFinite(nLat2) || !Number.isFinite(nLon2)) {
    return null;
  }

  if (nLat1 < -90 || nLat1 > 90 || nLat2 < -90 || nLat2 > 90) return null;
  if (nLon1 < -180 || nLon1 > 180 || nLon2 < -180 || nLon2 > 180) return null;

  if (nLat1 === nLat2 && nLon1 === nLon2) {
    return 0;
  }

  const toRad = Math.PI / 180;
  const dLat = (nLat2 - nLat1) * toRad;

  let diffLon = nLon2 - nLon1;
  diffLon = ((((diffLon + 180) % 360) + 360) % 360) - 180;
  const dLon = diffLon * toRad;

  const lat1Rad = nLat1 * toRad;
  const lat2Rad = nLat2 * toRad;

  const sinHalfDLat = Math.sin(dLat / 2);
  const sinHalfDLon = Math.sin(dLon / 2);

  const a =
    sinHalfDLat * sinHalfDLat +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * sinHalfDLon * sinHalfDLon;

  const clampedA = Math.min(1.0, Math.max(0.0, a));
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));

  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

/**
 * Legacy wrapper returning formatted distance string like "1.2".
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const dist = haversineDistanceKm(lat1, lon1, lat2, lon2);
  return dist !== null ? dist.toFixed(1) : null;
}

/**
 * Evaluates whether a customer address falls within a restaurant's delivery serviceability radius.
 *
 * @param {Object} address - Object with latitude and longitude properties
 * @param {Object} restaurant - Object with latitude, longitude, and maxDeliveryRadiusKm
 * @returns {{ isServiceable: boolean, distanceKm: number, maxRadiusKm: number }|null}
 */
export function isAddressWithinDeliveryRadius(address, restaurant) {
  if (!address || !restaurant) return null;

  const addrLat = address.latitude ?? address.coordinates?.lat;
  const addrLon = address.longitude ?? address.coordinates?.lng;
  const restLat = restaurant.latitude ?? restaurant.coordinates?.lat;
  const restLon = restaurant.longitude ?? restaurant.coordinates?.lng;

  const dist = haversineDistanceKm(addrLat, addrLon, restLat, restLon);
  if (dist === null) return null;

  const maxRadiusKm = Number(restaurant.maxDeliveryRadiusKm || 10.0);
  return {
    isServiceable: dist <= maxRadiusKm,
    distanceKm: dist,
    maxRadiusKm,
  };
}
