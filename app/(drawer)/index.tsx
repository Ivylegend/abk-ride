import AppMap from "@/components/AppMap";
import CourierDeliverySheet from "@/components/CourierDeliverySheet";
import RiderNotificationList from "@/components/delivery/RiderNotificationList";
import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useNavigation } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const isMapInteracting = useSharedValue(0);

  const mapGesture = Gesture.Pan()
    .onBegin(() => {
      isMapInteracting.value = 1;
    })
    .onFinalize(() => {
      isMapInteracting.value = 0;
    });

  return (
    <View className="flex-1 bg-gray-100">
      {/* Mock Map Background */}
      <GestureDetector gesture={mapGesture}>
        <View
          style={StyleSheet.absoluteFill}
          className="bg-gray-300 items-center justify-center"
        >
          <AppMap
            initialRegion={{
              latitude: 6.5244,
              longitude: 3.3792,
              latitudeDelta: 0.0922,
              longitudeDelta: 0.0421,
            }}
            markers={[
              {
                id: "pickup",
                coordinate: { latitude: 6.5244, longitude: 3.3792 },
                title: "Pickup",
                description: "Houston Texas",
                pinColor: "green",
              },
              {
                id: "dropoff",
                coordinate: { latitude: 6.455, longitude: 3.3941 },
                title: "Dropoff",
                description: "Downtown Houston",
                pinColor: "red",
              },
            ]}
          />
          <Text className="text-gray-500 font-body">Map Background</Text>
        </View>
      </GestureDetector>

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
      <RiderNotificationList />

      {/* Expandable Bottom Sheet */}
      <CourierDeliverySheet isMapInteracting={isMapInteracting} />
    </View>
  );
}
