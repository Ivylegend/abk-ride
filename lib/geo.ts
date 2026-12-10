export interface LatLng {
  latitude: number;
  longitude: number;
}

const R = 6371; // km
const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

export const isValidCoord = (c?: Partial<LatLng> | null): c is LatLng =>
  !!c &&
  typeof c.latitude === "number" &&
  typeof c.longitude === "number" &&
  Number.isFinite(c.latitude) &&
  Number.isFinite(c.longitude) &&
  !(c.latitude === 0 && c.longitude === 0);

export const toLatLng = (
  lat?: string | number | null,
  lng?: string | number | null,
): LatLng | null => {
  if (lat == null || lng == null) return null;
  const c = { latitude: Number(lat), longitude: Number(lng) };
  return isValidCoord(c) ? c : null;
};

/** Great-circle distance in km. */
export const distanceKm = (a?: LatLng | null, b?: LatLng | null) => {
  if (!a || !b) return null;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

/** Initial bearing from a to b, degrees clockwise from north (0–360). */
export const bearing = (a: LatLng, b: LatLng) => {
  const φ1 = toRad(a.latitude);
  const φ2 = toRad(b.latitude);
  const Δλ = toRad(b.longitude - a.longitude);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const lerpCoord = (a: LatLng, b: LatLng, t: number): LatLng => ({
  latitude: lerp(a.latitude, b.latitude, t),
  longitude: lerp(a.longitude, b.longitude, t),
});

/** Interpolate angles along the shortest arc (so 350° → 10° turns right). */
export const lerpAngle = (a: number, b: number, t: number) => {
  const delta = ((((b - a) % 360) + 540) % 360) - 180;
  return (a + delta * t + 360) % 360;
};

/** ETA in minutes for a distance at an average speed, never below 1. */
export const etaMinutes = (km?: number | null, speedKmh = 25) =>
  km == null ? null : Math.max(1, Math.round((km / speedKmh) * 60));

/**
 * Road distance is longer than straight-line distance; 1.3 is a common
 * urban detour factor, used only when the backend doesn't give us a value.
 */
export const roadKm = (km?: number | null) => (km == null ? null : km * 1.3);

export const formatKm = (km?: number | null) => {
  if (km == null) return "—";
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
};

export const formatEta = (mins?: number | null) => {
  if (mins == null) return "—";
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
};

/** Region that fits every coordinate, with padding. */
export const regionFor = (coords: LatLng[], pad = 1.6, minDelta = 0.012) => {
  const valid = coords.filter(isValidCoord);
  if (!valid.length) return null;
  const lats = valid.map((c) => c.latitude);
  const lngs = valid.map((c) => c.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * pad, minDelta),
    longitudeDelta: Math.max((maxLng - minLng) * pad, minDelta),
  };
};
