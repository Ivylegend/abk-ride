import {
  TOP_DOWN_ASPECT,
  VehicleArt,
  VehicleTopDown,
} from "@/components/vehicles/vehicle-art";
import { palette, shadows } from "@/constants/theme";
import { useAnimatedCoordinate } from "@/hooks/use-animated-coordinate";
import { LatLng } from "@/lib/geo";
import React, { memo, useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { Marker } from "react-native-maps";

/* ------------------------------------------------------------------ */
/* Vehicle marker                                                      */
/* ------------------------------------------------------------------ */

export interface MapVehicle {
  id: string;
  coordinate: LatLng;
  heading?: number | null;
  art: VehicleArt;
  title?: string;
  /** Highlight the vehicle the user is tracking. */
  active?: boolean;
}

const VEHICLE_HEIGHT = 46;

/**
 * Top-down vehicle that glides between location fixes and rotates to its
 * heading. Map rotation is disabled in AppMap, so rotating the view itself
 * keeps the vehicle aligned with the road.
 */
export const VehicleMarker = memo(function VehicleMarker({ vehicle }: { vehicle: MapVehicle }) {
  const { coord, heading } = useAnimatedCoordinate(vehicle.coordinate, {
    heading: vehicle.heading,
  });

  // Android rasterises custom marker views; keep tracking on so rotation
  // updates render. iOS re-renders native views without it.
  const tracks = Platform.OS === "android";

  if (!coord) return null;
  const width = VEHICLE_HEIGHT * TOP_DOWN_ASPECT[vehicle.art];
  const box = VEHICLE_HEIGHT + 18;

  return (
    <Marker
      identifier={vehicle.id}
      coordinate={coord}
      anchor={{ x: 0.5, y: 0.5 }}
      centerOffset={{ x: 0, y: 0 }}
      tracksViewChanges={tracks}
      zIndex={vehicle.active ? 30 : 20}
      title={vehicle.title}
    >
      <View style={{ width: box, height: box, alignItems: "center", justifyContent: "center" }}>
        {vehicle.active && (
          <View
            style={{
              position: "absolute",
              width: box,
              height: box,
              borderRadius: box / 2,
              backgroundColor: "rgba(22,163,74,0.14)",
              borderWidth: 1,
              borderColor: "rgba(22,163,74,0.35)",
            }}
          />
        )}
        <View
          style={{
            width,
            height: VEHICLE_HEIGHT,
            transform: [{ rotate: `${heading}deg` }],
          }}
        >
          <VehicleTopDown art={vehicle.art} />
        </View>
      </View>
    </Marker>
  );
});

/* ------------------------------------------------------------------ */
/* Pickup / dropoff pins                                               */
/* ------------------------------------------------------------------ */

export const StopMarker = memo(function StopMarker({
  kind,
  coordinate,
  label,
}: {
  kind: "pickup" | "dropoff";
  coordinate: LatLng;
  label?: string;
}) {
  // Let Android draw the label once, then freeze the bitmap.
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTracks(false), 600);
    return () => clearTimeout(t);
  }, [label]);

  const isPickup = kind === "pickup";
  return (
    <Marker
      identifier={kind}
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 1 }}
      tracksViewChanges={tracks}
      zIndex={10}
    >
      <View style={{ alignItems: "center" }}>
        {!!label && (
          <View
            style={[shadows.md, { maxWidth: 180 }]}
            className="mb-1.5 flex-row items-center rounded-full bg-ink px-3 py-1.5"
          >
            <Text numberOfLines={1} className="font-body-bold text-[11px] text-white">
              {label}
            </Text>
          </View>
        )}
        <View
          style={[
            shadows.md,
            {
              width: 22,
              height: 22,
              borderRadius: isPickup ? 11 : 5,
              backgroundColor: isPickup ? palette.brand : palette.ink,
              borderWidth: 3,
              borderColor: "#FFFFFF",
              alignItems: "center",
              justifyContent: "center",
            },
          ]}
        >
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: isPickup ? 3 : 1.5,
              backgroundColor: "#FFFFFF",
            }}
          />
        </View>
        <View style={{ width: 2, height: 8, backgroundColor: isPickup ? palette.brand : palette.ink }} />
      </View>
    </Marker>
  );
});
