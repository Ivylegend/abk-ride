import { useCurrentLocation } from "@/hooks/use-current-location";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import MapView, {
  MapViewProps,
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  Region,
} from "react-native-maps";

export interface MapMarker {
  id: string;
  coordinate: {
    latitude: number;
    longitude: number;
  };
  title?: string;
  description?: string;
  pinColor?: string;
}

interface AppMapProps extends MapViewProps {
  useCurrentLocationAsInitial?: boolean;
  markers?: MapMarker[];
  routeCoordinates?: { latitude: number; longitude: number }[];
  loadingComponent?: React.ReactNode;
}

export default function AppMap({
  useCurrentLocationAsInitial = false,
  markers = [],
  routeCoordinates = [],
  loadingComponent,
  initialRegion: initialRegionProp,
  ...mapProps
}: AppMapProps) {
  const { coords, loading } = useCurrentLocation();
  const [initialViewSet, setInitialViewSet] = useState(false);
  const [currentInitialRegion, setCurrentInitialRegion] = useState<
    Region | undefined
  >(initialRegionProp);

  useEffect(() => {
    if (
      useCurrentLocationAsInitial &&
      coords &&
      !initialViewSet &&
      !initialRegionProp
    ) {
      setCurrentInitialRegion({
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      });
      setInitialViewSet(true);
    }
  }, [useCurrentLocationAsInitial, coords, initialViewSet, initialRegionProp]);

  // If we're waiting for initial location and it's requested
  if (useCurrentLocationAsInitial && loading && !initialRegionProp) {
    return (
      <View style={styles.loadingContainer}>
        {loadingComponent || <ActivityIndicator size="large" color="#000" />}
      </View>
    );
  }

  return (
    <MapView
      style={styles.map}
      initialRegion={currentInitialRegion}
      provider={PROVIDER_GOOGLE}
      showsUserLocation={true}
      {...mapProps}
    >
      {markers.map((marker) => (
        <Marker
          key={marker.id}
          coordinate={marker.coordinate}
          title={marker.title}
          description={marker.description}
          pinColor={marker.pinColor}
        />
      ))}
      {routeCoordinates.length > 0 && (
        <Polyline
          coordinates={routeCoordinates}
          strokeColor="#3DC75A"
          strokeWidth={3}
          lineDashPattern={[5, 10]}
        />
      )}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
});
