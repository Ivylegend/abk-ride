import * as Location from "expo-location";
import { useEffect, useState } from "react";

export interface LocationState {
  coords: { latitude: number; longitude: number } | null;
  errorMsg: string | null;
  loading: boolean;
  permission: Location.PermissionStatus | null;
}

/**
 * Current device location (one fresh fix, using the last known position first
 * so the map can render instantly).
 */
export function useCurrentLocation() {
  const [state, setState] = useState<LocationState>({
    coords: null,
    errorMsg: null,
    loading: true,
    permission: null,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (status !== "granted") {
        setState({
          coords: null,
          errorMsg: "Permission to access location was denied",
          loading: false,
          permission: status,
        });
        return;
      }
      try {
        const last = await Location.getLastKnownPositionAsync();
        if (last && !cancelled) {
          setState({
            coords: { latitude: last.coords.latitude, longitude: last.coords.longitude },
            errorMsg: null,
            loading: false,
            permission: status,
          });
        }
        const fresh = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!cancelled) {
          setState({
            coords: { latitude: fresh.coords.latitude, longitude: fresh.coords.longitude },
            errorMsg: null,
            loading: false,
            permission: status,
          });
        }
      } catch {
        if (!cancelled) {
          setState((s) => ({ ...s, errorMsg: "Could not fetch location", loading: false }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
