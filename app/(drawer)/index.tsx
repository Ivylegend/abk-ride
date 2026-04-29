import AppMap from "@/components/AppMap";
import CourierDeliverySheet from "@/components/CourierDeliverySheet";
import RiderNotificationList from "@/components/delivery/RiderNotificationList";
import TrackOrderNotification from "@/components/delivery/TrackOrderNotification";
import { useRealtime } from "@/providers/RealtimeProvider";
import { useDeliveryStore } from "@/store/use-delivery-store";
import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import * as Location from "expo-location";
import { useNavigation } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const isMapInteracting = useSharedValue(0);
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );
  const {
    activeOrder,
    pickup,
    dropoff,
    pickupCoords,
    dropoffCoords,
  } = useDeliveryStore();
  const { activeRiderLocation } = useRealtime();

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.log("Permission to access location was denied");
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});

      setLocation(currentLocation);
    })();
  }, []);

  const { showTrackNotification, setShowTrackNotification } =
    useDeliveryStore();

  const mapRegion = location
    ? pickupCoords && dropoffCoords
      ? {
          latitude: (pickupCoords.lat + dropoffCoords.lat) / 2,
          longitude: (pickupCoords.lng + dropoffCoords.lng) / 2,
          latitudeDelta:
            Math.max(Math.abs(pickupCoords.lat - dropoffCoords.lat) * 1.8, 0.04),
          longitudeDelta:
            Math.max(
              Math.abs(pickupCoords.lng - dropoffCoords.lng) * 1.8,
              0.04,
            ),
        }
      : {
          latitude: pickupCoords ? pickupCoords.lat : location.coords.latitude,
          longitude: pickupCoords ? pickupCoords.lng : location.coords.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }
    : null;

  return (
    <View className="flex-1 bg-surfaceGreen">
      <View
        style={StyleSheet.absoluteFill}
        className="items-center justify-center bg-[#DDF4E0]"
      >
        {location && (
          <AppMap
            key={`${pickupCoords?.lat ?? location.coords.latitude}-${pickupCoords?.lng ?? location.coords.longitude}-${dropoffCoords?.lat ?? ""}-${dropoffCoords?.lng ?? ""}`}
            onTouchStart={() => {
              isMapInteracting.value = 1;
            }}
            onTouchEnd={() => {
              isMapInteracting.value = 0;
            }}
            onRegionChange={(region, details) => {
              if (details?.isGesture) {
                isMapInteracting.value = 1;
              }
            }}
            onRegionChangeComplete={(region, details) => {
              if (details?.isGesture) {
                isMapInteracting.value = 0;
              }
            }}
            initialRegion={mapRegion ?? undefined}
            markers={[
              {
                id: "pickup",
                coordinate: {
                  latitude: pickupCoords?.lat ?? location.coords.latitude,
                  longitude: pickupCoords?.lng ?? location.coords.longitude,
                },
                title: "Pickup",
                description: pickup || "Your Location",
                pinColor: "#16A34A",
              },
              ...(dropoffCoords
                ? [
                    {
                      id: "dropoff",
                      coordinate: {
                        latitude: dropoffCoords.lat,
                        longitude: dropoffCoords.lng,
                      },
                      title: "Dropoff",
                      description: dropoff || "Dropoff Location",
                      pinColor: "#14532D",
                    },
                  ]
                : []),
              ...(activeRiderLocation?.current_lat &&
              activeRiderLocation?.current_lng
                ? [
                    {
                      id: "rider",
                      coordinate: {
                        latitude: activeRiderLocation.current_lat,
                        longitude: activeRiderLocation.current_lng,
                      },
                      title: "Rider",
                      description: "Live rider location",
                      pinColor: "#F59E0B",
                    },
                  ]
                : []),
            ]}
            routeCoordinates={
              activeRiderLocation?.current_lat &&
              activeRiderLocation?.current_lng &&
              pickupCoords &&
              dropoffCoords &&
              activeOrder?.status &&
              ["picked_up", "in_transit"].includes(activeOrder.status)
                ? [
                    {
                      latitude: activeRiderLocation.current_lat,
                      longitude: activeRiderLocation.current_lng,
                    },
                    {
                      latitude: dropoffCoords.lat,
                      longitude: dropoffCoords.lng,
                    },
                  ]
                : pickupCoords && dropoffCoords
                ? [
                    {
                      latitude: pickupCoords.lat,
                      longitude: pickupCoords.lng,
                    },
                    {
                      latitude: dropoffCoords.lat,
                      longitude: dropoffCoords.lng,
                    },
                  ]
                : []
            }
          />
        )}
      </View>

      <SafeAreaView
        className="flex-1 px-6 pointer-events-box-none"
        edges={["top"]}
        style={{ zIndex: 100 }}
      >
        <View
          className="mt-4 pointer-events-box-none"
          style={{ zIndex: 100 }}
        >
          <TouchableOpacity
            onPress={() => navigation.openDrawer()}
            className="h-12 w-12 rounded-full items-center justify-center bg-white shadow-sm"
          >
            <Ionicons name="menu" size={24} color="#14532D" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Global Rider Notifications (Top Toast Style) */}
      <View
        style={{
          position: "absolute",
          top: 100,
          left: 0,
          right: 0,
          zIndex: 3000,
        }}
        pointerEvents="box-none"
      >
        {showTrackNotification && (
          <TrackOrderNotification
            onDismiss={() => setShowTrackNotification(false)}
          />
        )}
      </View>

      <RiderNotificationList />

      {/* Expandable Bottom Sheet */}
      <CourierDeliverySheet isMapInteracting={isMapInteracting} />
    </View>
  );
}
