import AppMap from "@/components/AppMap";
import CourierDeliverySheet from "@/components/CourierDeliverySheet";
import CustomerBidNotificationList from "@/components/delivery/CustomerBidNotificationList";
import RiderNotificationList from "@/components/delivery/RiderNotificationList";
import TrackOrderNotification from "@/components/delivery/TrackOrderNotification";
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
  const { pickup, dropoff, pickupCoords, dropoffCoords } = useDeliveryStore();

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

  return (
    <View className="flex-1 bg-gray-100">
      {/* Mock Map Background */}
      <View
        style={StyleSheet.absoluteFill}
        className="bg-gray-300 items-center justify-center"
      >
        {location && (
          <AppMap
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
            initialRegion={{
              latitude: pickupCoords
                ? pickupCoords.lat
                : location.coords.latitude,
              longitude: pickupCoords
                ? pickupCoords.lng
                : location.coords.longitude,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
            markers={[
              {
                id: "pickup",
                coordinate: {
                  latitude: pickupCoords?.lat ?? location.coords.latitude,
                  longitude: pickupCoords?.lng ?? location.coords.longitude,
                },
                title: "Pickup",
                description: pickup || "Your Location",
                pinColor: "green",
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
                      pinColor: "red",
                    },
                  ]
                : []),
            ]}
          />
        )}
      </View>

      <SafeAreaView
        className="flex-1 px-6 pointer-events-box-none"
        edges={["top"]}
        style={{ zIndex: 100 }}
      >
        {/* Top Header */}
        <View
          className="flex-row items-center justify-between mt-4 pointer-events-box-none"
          style={{ zIndex: 100 }}
        >
          <TouchableOpacity
            onPress={() => navigation.openDrawer()}
            className="h-12 w-12 bg-white rounded-full items-center justify-center shadow-sm"
          >
            <Ionicons name="menu" size={28} color="black" />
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
      <CustomerBidNotificationList />

      {/* Expandable Bottom Sheet */}
      <CourierDeliverySheet isMapInteracting={isMapInteracting} />
    </View>
  );
}
