import { MapVehicle, StopMarker, VehicleMarker } from "@/components/map/markers";
import { mapStyle, palette } from "@/constants/theme";
import { isValidCoord, LatLng, regionFor } from "@/lib/geo";
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { Platform, StyleSheet, useWindowDimensions } from "react-native";
import MapView, {
  EdgePadding,
  MapViewProps,
  Polyline,
  PROVIDER_DEFAULT,
  PROVIDER_GOOGLE,
} from "react-native-maps";

export type { MapVehicle } from "@/components/map/markers";

export interface AppMapHandle {
  /** Fit pickup, dropoff and vehicles in view. */
  fitAll: (animated?: boolean) => void;
  /** Center on a coordinate. */
  centerOn: (c: LatLng, zoomDelta?: number) => void;
}

interface Stop {
  coordinate: LatLng;
  label?: string;
}

export interface AppMapProps extends Omit<MapViewProps, "provider"> {
  pickup?: Stop | null;
  dropoff?: Stop | null;
  vehicles?: MapVehicle[];
  /** Solid route line (e.g. road route pickup → dropoff). */
  route?: LatLng[];
  /** Dashed approach line (e.g. vehicle → pickup). */
  approach?: LatLng[];
  /** Keep the camera on this vehicle as it moves. */
  followVehicleId?: string | null;
  /** Change this value to re-fit the camera to all points. */
  fitKey?: string;
  edgePadding?: Partial<EdgePadding>;
  /** Called when the user drags/zooms the map (pauses follow mode). */
  onUserGesture?: () => void;
}

const DEFAULT_PADDING: EdgePadding = { top: 120, right: 60, bottom: 360, left: 60 };
const FOLLOW_PAUSE_MS = 8000;

/**
 * App-wide map. Apple Maps on iOS (no key needed, native look), Google Maps on
 * Android with a muted custom style. Rotation and tilt are disabled so
 * vehicle headings always line up with the roads.
 */
const AppMap = forwardRef<AppMapHandle, AppMapProps>(function AppMap(
  {
    pickup,
    dropoff,
    vehicles = [],
    route,
    approach,
    followVehicleId,
    fitKey,
    edgePadding,
    onUserGesture,
    children,
    initialRegion,
    onPanDrag,
    onRegionChangeComplete,
    ...mapProps
  },
  ref,
) {
  const mapRef = useRef<MapView>(null);
  const lastGestureAt = useRef(0);
  const { height: windowHeight } = useWindowDimensions();
  const requested = { ...DEFAULT_PADDING, ...edgePadding };
  // A tall bottom sheet can leave almost no visible map, which makes fits zoom
  // out to the whole region. Always keep at least ~30% of the height to frame in.
  const maxVertical = windowHeight * 0.7;
  const padding =
    requested.top + requested.bottom > maxVertical
      ? { ...requested, bottom: Math.max(40, maxVertical - requested.top) }
      : requested;

  const allPoints = useCallback((): LatLng[] => {
    const pts: LatLng[] = [];
    if (pickup && isValidCoord(pickup.coordinate)) pts.push(pickup.coordinate);
    if (dropoff && isValidCoord(dropoff.coordinate)) pts.push(dropoff.coordinate);
    vehicles.forEach((v) => isValidCoord(v.coordinate) && pts.push(v.coordinate));
    return pts;
  }, [pickup, dropoff, vehicles]);

  const fitAll = useCallback(
    (animated = true) => {
      const pts = allPoints();
      if (!mapRef.current || pts.length === 0) return;
      if (pts.length === 1) {
        mapRef.current.animateToRegion(
          { ...pts[0], latitudeDelta: 0.012, longitudeDelta: 0.012 },
          animated ? 600 : 0,
        );
        return;
      }
      mapRef.current.fitToCoordinates(pts, { edgePadding: padding, animated });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allPoints, padding.top, padding.bottom, padding.left, padding.right],
  );

  useImperativeHandle(ref, () => ({
    fitAll,
    centerOn: (c, zoomDelta = 0.012) =>
      mapRef.current?.animateToRegion(
        { ...c, latitudeDelta: zoomDelta, longitudeDelta: zoomDelta },
        600,
      ),
  }));

  // Re-fit when the caller's fitKey changes (new route, new trip phase…).
  useEffect(() => {
    if (!fitKey) return;
    const t = setTimeout(() => fitAll(true), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  // Follow mode: glide the camera along with the tracked vehicle.
  const followed = vehicles.find((v) => v.id === followVehicleId);
  useEffect(() => {
    if (!followed || !mapRef.current) return;
    if (Date.now() - lastGestureAt.current < FOLLOW_PAUSE_MS) return;
    // Keep the vehicle and its stops framed in the area above the sheet
    // (centering alone would hide the vehicle behind the bottom sheet).
    const pts = allPoints();
    if (pts.length > 1) mapRef.current.fitToCoordinates(pts, { edgePadding: padding, animated: true });
    else mapRef.current.animateCamera({ center: followed.coordinate }, { duration: 1800 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [followed?.coordinate.latitude, followed?.coordinate.longitude]);

  const fallbackRegion =
    initialRegion ??
    regionFor(allPoints()) ?? {
      // Default: Nigeria-wide until we know where the user is.
      latitude: 7.3775,
      longitude: 3.947,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    };

  return (
    <MapView
      ref={mapRef}
      style={styles.map}
      provider={Platform.OS === "android" ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
      customMapStyle={Platform.OS === "android" ? mapStyle : undefined}
      mapType={Platform.OS === "ios" ? "mutedStandard" : "standard"}
      initialRegion={fallbackRegion}
      showsUserLocation
      showsMyLocationButton={false}
      showsCompass={false}
      showsPointsOfInterests={false}
      showsBuildings={false}
      showsTraffic={false}
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      onPanDrag={(e) => {
        lastGestureAt.current = Date.now();
        onUserGesture?.();
        onPanDrag?.(e);
      }}
      onRegionChangeComplete={(region, details) => {
        if (details?.isGesture) {
          lastGestureAt.current = Date.now();
          onUserGesture?.();
        }
        onRegionChangeComplete?.(region, details);
      }}
      {...mapProps}
    >
      {route && route.length > 1 && (
        <>
          <Polyline coordinates={route} strokeColor={palette.ink} strokeWidth={7} zIndex={1} />
          <Polyline coordinates={route} strokeColor={palette.brand} strokeWidth={4} zIndex={2} />
        </>
      )}
      {approach && approach.length > 1 && (
        <Polyline
          coordinates={approach}
          strokeColor={palette.ink}
          strokeWidth={3}
          lineDashPattern={[2, 8]}
          lineCap="round"
          zIndex={3}
        />
      )}
      {pickup && isValidCoord(pickup.coordinate) && (
        <StopMarker kind="pickup" coordinate={pickup.coordinate} label={pickup.label} />
      )}
      {dropoff && isValidCoord(dropoff.coordinate) && (
        <StopMarker kind="dropoff" coordinate={dropoff.coordinate} label={dropoff.label} />
      )}
      {vehicles
        .filter((v) => isValidCoord(v.coordinate))
        .map((v) => (
          <VehicleMarker key={v.id} vehicle={v} />
        ))}
      {children}
    </MapView>
  );
});

const styles = StyleSheet.create({
  map: { ...StyleSheet.absoluteFill },
});

export default AppMap;
