import * as Location from "expo-location";
import { useEffect, useState } from "react";

export interface LocationState {
  coords: {
    latitude: number;
    longitude: number;
  } | null;
  errorMsg: string | null;
  loading: boolean;
}

export function useCurrentLocation() {
  const [location, setLocation] = useState<LocationState>({
    coords: null,
    errorMsg: null,
    loading: true,
  });

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocation({
          coords: null,
          errorMsg: "Permission to access location was denied",
          loading: false,
        });
        return;
      }

      try {
        let currentLocation = await Location.getCurrentPositionAsync({});
        setLocation({
          coords: {
            latitude: currentLocation.coords.latitude,
            longitude: currentLocation.coords.longitude,
          },
          errorMsg: null,
          loading: false,
        });
      } catch {
        setLocation({
          coords: null,
          errorMsg: "Could not fetch location",
          loading: false,
        });
      }
    })();
  }, []);

  return location;
}
