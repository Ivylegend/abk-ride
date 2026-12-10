import { updateMyLocation } from "@/lib/actions/riders.actions";
import {
  startBackgroundLocation,
  stopBackgroundLocation,
} from "@/lib/background-location";
import { distanceKm, LatLng } from "@/lib/geo";
import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";

const MIN_INTERVAL_MS = 4000; // don't PATCH more often than this…
const FORCE_DISTANCE_KM = 0.03; // …unless the rider moved 30 m+

export interface RiderFix {
  coordinate: LatLng;
  heading: number | null;
  speed: number | null;
}

/**
 * While a rider is online (or carrying a job) this streams their GPS position
 * to the backend so customers see the vehicle move in real time.
 *
 * - With "Always" permission, the OS background task (lib/background-location)
 *   does the uploading, so tracking continues with the app in the background
 *   or the screen locked. The foreground watcher then only drives the map.
 * - Without it, the foreground watcher uploads while the app is open.
 */
export function useRiderLocationBroadcast(enabled: boolean) {
  const [fix, setFix] = useState<RiderFix | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [backgroundActive, setBackgroundActive] = useState(false);
  const lastSent = useRef<{ at: number; coord: LatLng } | null>(null);
  const inFlight = useRef(false);
  const background = useRef(false);

  // Start/stop the OS-level background updates with the rider's state. Not
  // stopped on unmount, so tracking survives navigation and backgrounding.
  useEffect(() => {
    let cancelled = false;
    if (enabled) {
      startBackgroundLocation().then((ok) => {
        if (cancelled) return;
        background.current = ok;
        setBackgroundActive(ok);
      });
    } else {
      background.current = false;
      stopBackgroundLocation().then(() => !cancelled && setBackgroundActive(false));
    }
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Location permission is required to receive and complete trips.");
        return;
      }
      setError(null);

      sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 2000,
          distanceInterval: 4,
        },
        (loc) => {
          if (cancelled) return;
          const coordinate = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
          const heading =
            loc.coords.heading != null && loc.coords.heading >= 0 ? loc.coords.heading : null;
          setFix({ coordinate, heading, speed: loc.coords.speed ?? null });

          if (background.current) return; // background task is uploading

          const now = Date.now();
          const last = lastSent.current;
          const moved = last ? (distanceKm(last.coord, coordinate) ?? 0) : Infinity;
          const due = !last || now - last.at >= MIN_INTERVAL_MS || moved >= FORCE_DISTANCE_KM;
          if (!due || inFlight.current) return;

          inFlight.current = true;
          lastSent.current = { at: now, coord: coordinate };
          updateMyLocation({
            is_available: true,
            current_lat: coordinate.latitude,
            current_lng: coordinate.longitude,
            heading,
          })
            .catch((e) => console.log("Location broadcast failed", e?.message))
            .finally(() => {
              inFlight.current = false;
            });
        },
      );
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [enabled]);

  return { fix, error, backgroundActive };
}
