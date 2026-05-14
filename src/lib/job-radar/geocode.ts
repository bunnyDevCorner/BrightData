const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  "san jose": { lat: 37.3382, lng: -121.8863 },
  "santa clara": { lat: 37.3541, lng: -121.9552 },
  sunnyvale: { lat: 37.3688, lng: -122.0363 },
  "mountain view": { lat: 37.3861, lng: -122.0839 },
  "palo alto": { lat: 37.4419, lng: -122.143 },
  cupertino: { lat: 37.323, lng: -122.0322 },
  milpitas: { lat: 37.4323, lng: -121.8996 },
  fremont: { lat: 37.5485, lng: -121.9886 },
  "redwood city": { lat: 37.4852, lng: -122.2364 },
  "san francisco": { lat: 37.7749, lng: -122.4194 },
  oakland: { lat: 37.8044, lng: -122.2712 },
  berkeley: { lat: 37.8715, lng: -122.273 },
  "san mateo": { lat: 37.5629, lng: -122.3255 },
  "menlo park": { lat: 37.4529, lng: -122.1817 },
  "foster city": { lat: 37.5585, lng: -122.2711 },
  hayward: { lat: 37.6688, lng: -122.0808 },
  "south san francisco": { lat: 37.6547, lng: -122.4077 },
  // Broader US tech hubs as fallbacks
  seattle: { lat: 47.6062, lng: -122.3321 },
  bellevue: { lat: 47.6101, lng: -122.2015 },
  "new york": { lat: 40.7128, lng: -74.006 },
  brooklyn: { lat: 40.6782, lng: -73.9442 },
  boston: { lat: 42.3601, lng: -71.0589 },
  cambridge: { lat: 42.3736, lng: -71.1097 },
  austin: { lat: 30.2672, lng: -97.7431 },
  denver: { lat: 39.7392, lng: -104.9903 },
  chicago: { lat: 41.8781, lng: -87.6298 },
  "los angeles": { lat: 34.0522, lng: -118.2437 },
  "san diego": { lat: 32.7157, lng: -117.1611 },
  miami: { lat: 25.7617, lng: -80.1918 },
  atlanta: { lat: 33.749, lng: -84.388 },
  london: { lat: 51.5074, lng: -0.1278 },
  toronto: { lat: 43.6532, lng: -79.3832 },
  remote: { lat: 39.8283, lng: -98.5795 }, // continental US centroid
  "bay area": { lat: 37.7749, lng: -122.4194 },
  "silicon valley": { lat: 37.3875, lng: -122.0575 },
  california: { lat: 37.3382, lng: -121.8863 },
  "united states": { lat: 39.8283, lng: -98.5795 },
  usa: { lat: 39.8283, lng: -98.5795 },
  washington: { lat: 47.6062, lng: -122.3321 },
  texas: { lat: 30.2672, lng: -97.7431 },
  "new york state": { lat: 40.7128, lng: -74.006 },
};

export function geocodeJobLocation(
  location: string | undefined
): { lat: number; lng: number } | undefined {
  if (!location) return undefined;
  const normalized = location.toLowerCase();
  for (const [city, coords] of Object.entries(CITY_COORDS)) {
    if (normalized.includes(city)) return coords;
  }
  return undefined;
}

export function jitterCoordinate(value: number): number {
  return value + (Math.random() - 0.5) * 0.02;
}
