/**
 * Road routes via the Google Directions API, using the same key as Places.
 * If the Directions API isn't enabled for the key, or the request fails, the
 * map falls back to a straight dashed line and haversine estimates.
 */
import { LatLng } from "./geo";
import { MOCK_API } from "./mock/config";
import { mockPath, pathKm } from "./mock/routes";

const KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

export interface RouteResult {
  coordinates: LatLng[];
  distanceKm: number;
  durationMin: number;
}

const cache = new Map<string, RouteResult | null>();

const keyFor = (a: LatLng, b: LatLng) =>
  [a.latitude, a.longitude, b.latitude, b.longitude].map((n) => n.toFixed(4)).join(",");

/** Decode a Google encoded polyline. */
export const decodePolyline = (encoded: string): LatLng[] => {
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let b: number;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return points;
};

export async function fetchRoute(
  origin: LatLng,
  destination: LatLng,
  mode: "driving" | "two_wheeler" = "driving",
): Promise<RouteResult | null> {
  // Demo mode: road-like paths that the simulated riders actually follow.
  if (MOCK_API) {
    const coordinates = mockPath(origin, destination);
    const distanceKm = pathKm(coordinates);
    return { coordinates, distanceKm, durationMin: Math.max(1, Math.round((distanceKm / 26) * 60)) };
  }
  if (!KEY) return null;
  const k = `${mode}:${keyFor(origin, destination)}`;
  if (cache.has(k)) return cache.get(k) ?? null;

  try {
    const url =
      "https://maps.googleapis.com/maps/api/directions/json" +
      `?origin=${origin.latitude},${origin.longitude}` +
      `&destination=${destination.latitude},${destination.longitude}` +
      `&mode=driving&key=${KEY}`;
    const res = await fetch(url);
    const json = await res.json();
    const route = json?.routes?.[0];
    const leg = route?.legs?.[0];
    if (!route || !leg) {
      cache.set(k, null);
      return null;
    }
    const result: RouteResult = {
      coordinates: decodePolyline(route.overview_polyline.points),
      distanceKm: leg.distance.value / 1000,
      durationMin: Math.max(1, Math.round(leg.duration.value / 60)),
    };
    cache.set(k, result);
    return result;
  } catch {
    return null;
  }
}
