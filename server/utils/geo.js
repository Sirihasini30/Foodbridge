/**
 * Geospatial utilities using Haversine formula and GeoJSON [lng, lat] validation.
 */
function parseCoordinates(lngInput, latInput, fallback = [78.4867, 17.385]) {
  const lng = Number(lngInput);
  const lat = Number(latInput);
  if (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  ) {
    return [lng, lat];
  }
  return fallback;
}

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (
    ![lat1, lon1, lat2, lon2].every((v) => typeof v === 'number' && Number.isFinite(v))
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

module.exports = { parseCoordinates, calculateDistanceKm };
