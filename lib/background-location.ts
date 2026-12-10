/**
 * Background location for riders.
 *
 * While a rider is online or carrying a job, the OS keeps delivering GPS fixes
 * to this task even when the app is backgrounded or the screen is locked
 * (Android shows a persistent "You're online" notification; iOS shows the blue
 * location pill). Each fix is PATCHed to /riders/me/location so customers keep
 * seeing the vehicle move.
 *
 * `defineTask` must run at app start, so this module is imported from the
 * root layout.
 */
import { palette } from "@/constants/theme";
import { updateMyLocation } from "@/lib/actions/riders.actions";
import { secureStorage } from "@/utils/storage/secure-storage";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

export const RIDER_LOCATION_TASK = "abk-rider-location";

const MIN_INTERVAL_MS = 4000;
let lastSentAt = 0;

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  RIDER_LOCATION_TASK,
  async ({ data, error }) => {
    if (error || !data?.locations?.length) return;
    const now = Date.now();
    if (now - lastSentAt < MIN_INTERVAL_MS) return;

    // Signed out (or token wiped): stop sharing location immediately.
    const token = await secureStorage.getToken();
    if (!token) {
      await stopBackgroundLocation();
      return;
    }

    const loc = data.locations[data.locations.length - 1];
    lastSentAt = now;
    const heading = loc.coords.heading != null && loc.coords.heading >= 0 ? loc.coords.heading : null;
    try {
      await updateMyLocation({
        is_available: true,
        current_lat: loc.coords.latitude,
        current_lng: loc.coords.longitude,
        heading,
      });
    } catch (e: any) {
      if (e?.response?.status === 401) await stopBackgroundLocation();
    }
  },
);

export type BackgroundPermission = "granted" | "denied" | "unavailable";

/** Ask for "Always" location. Call only after foreground permission is granted. */
export async function requestBackgroundPermission(): Promise<BackgroundPermission> {
  try {
    if (!(await TaskManager.isAvailableAsync())) return "unavailable";
    const current = await Location.getBackgroundPermissionsAsync();
    if (current.granted) return "granted";
    if (!current.canAskAgain) return "denied";
    const res = await Location.requestBackgroundPermissionsAsync();
    return res.granted ? "granted" : "denied";
  } catch {
    return "unavailable";
  }
}

export async function isBackgroundLocationRunning() {
  try {
    return await Location.hasStartedLocationUpdatesAsync(RIDER_LOCATION_TASK);
  } catch {
    return false;
  }
}

/** Starts (or keeps) background updates. Returns false if not permitted. */
export async function startBackgroundLocation(): Promise<boolean> {
  const perm = await Location.getBackgroundPermissionsAsync().catch(() => null);
  if (!perm?.granted) return false;
  if (await isBackgroundLocationRunning()) return true;
  try {
    await Location.startLocationUpdatesAsync(RIDER_LOCATION_TASK, {
      accuracy: Location.Accuracy.High,
      timeInterval: 5000,
      distanceInterval: 15,
      deferredUpdatesInterval: 5000,
      pausesUpdatesAutomatically: false,
      activityType: Location.ActivityType.AutomotiveNavigation,
      showsBackgroundLocationIndicator: true,
      ...(Platform.OS === "android" && {
        foregroundService: {
          notificationTitle: "You're online on ABK Ride",
          notificationBody: "Sharing your location with customers while you're online or on a trip.",
          notificationColor: palette.brand,
          killServiceOnDestroy: false,
        },
      }),
    });
    return true;
  } catch (e) {
    console.log("Background location failed to start", (e as Error)?.message);
    return false;
  }
}

export async function stopBackgroundLocation() {
  try {
    if (await isBackgroundLocationRunning()) {
      await Location.stopLocationUpdatesAsync(RIDER_LOCATION_TASK);
    }
  } catch {}
}
