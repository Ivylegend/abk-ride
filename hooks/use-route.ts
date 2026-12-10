import { fetchRoute } from "@/lib/directions";
import { distanceKm, etaMinutes, isValidCoord, LatLng, roadKm } from "@/lib/geo";
import { useQuery } from "@tanstack/react-query";

/**
 * Road route between two points with distance/ETA. Falls back to a straight
 * line and a detour-adjusted haversine estimate when Directions is
 * unavailable.
 */
export function useRoute(
  origin?: LatLng | null,
  destination?: LatLng | null,
  speedKmh = 25,
) {
  const enabled = isValidCoord(origin) && isValidCoord(destination);
  const key = enabled
    ? [origin!.latitude, origin!.longitude, destination!.latitude, destination!.longitude].map(
        (n) => n.toFixed(4),
      )
    : [];

  const { data, isFetching } = useQuery({
    queryKey: ["route", ...key],
    queryFn: () => fetchRoute(origin!, destination!),
    enabled,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  if (!enabled) {
    return { coordinates: [] as LatLng[], distanceKm: null, durationMin: null, isRoad: false, isFetching };
  }

  if (data) {
    return { ...data, isRoad: true, isFetching };
  }

  const km = roadKm(distanceKm(origin!, destination!));
  return {
    coordinates: [origin!, destination!],
    distanceKm: km,
    durationMin: etaMinutes(km, speedKmh),
    isRoad: false,
    isFetching,
  };
}
