import { bearing, distanceKm, LatLng } from "@/lib/geo";

/**
 * A road-like path for demo mode: east/west first, then north/south. The rule
 * is stable, so the remaining route from any point on it is the rest of the
 * same path (the drawn route and the simulated vehicle always agree).
 */
export function mockPath(a: LatLng, b: LatLng): LatLng[] {
  const corner = { latitude: a.latitude, longitude: b.longitude };
  const pts = [a];
  if (distanceKm(a, corner)! > 0.005 && distanceKm(corner, b)! > 0.005) pts.push(corner);
  pts.push(b);
  return pts;
}

export const pathKm = (pts: LatLng[]) =>
  pts.slice(1).reduce((sum, p, i) => sum + (distanceKm(pts[i], p) ?? 0), 0);

/** Point and heading after travelling `km` along the path. */
export function pointAlong(pts: LatLng[], km: number): { coord: LatLng; heading: number; done: boolean } {
  let left = km;
  for (let i = 1; i < pts.length; i++) {
    const seg = distanceKm(pts[i - 1], pts[i]) ?? 0;
    const heading = bearing(pts[i - 1], pts[i]);
    if (left <= seg || i === pts.length - 1) {
      const t = seg > 0 ? Math.min(1, left / seg) : 1;
      return {
        coord: {
          latitude: pts[i - 1].latitude + (pts[i].latitude - pts[i - 1].latitude) * t,
          longitude: pts[i - 1].longitude + (pts[i].longitude - pts[i - 1].longitude) * t,
        },
        heading,
        done: i === pts.length - 1 && left >= seg,
      };
    }
    left -= seg;
  }
  return { coord: pts[pts.length - 1], heading: 0, done: true };
}

/** A point roughly `km` away from `c` in a given compass direction. */
export const offset = (c: LatLng, km: number, deg: number): LatLng => {
  const rad = (deg * Math.PI) / 180;
  return {
    latitude: c.latitude + (km / 111) * Math.cos(rad),
    longitude: c.longitude + (km / (111 * Math.cos((c.latitude * Math.PI) / 180))) * Math.sin(rad),
  };
};
