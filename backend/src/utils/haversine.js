/**
 * Haversine formula for distance calculation between two lat/lng points.
 * Returns distance in kilometers.
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Bounding box filter for initial DB query optimization.
 * Returns min/max lat/lng for a given center + radius.
 */
function getBoundingBox(lat, lng, radiusKm) {
  const latDelta = radiusKm / 111.32;
  const lngDelta = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));

  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
}

/**
 * Sort results by distance and attach distance field.
 */
function sortByDistance(items, userLat, userLng, latField = 'latitude', lngField = 'longitude') {
  return items
    .map((item) => {
      const lat = parseFloat(item[latField]);
      const lng = parseFloat(item[lngField]);
      const distance = haversineDistance(userLat, userLng, lat, lng);
      return { ...item, distance: Math.round(distance * 100) / 100 };
    })
    .sort((a, b) => a.distance - b.distance);
}

module.exports = {
  haversineDistance,
  getBoundingBox,
  sortByDistance,
};
