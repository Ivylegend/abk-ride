import AppMap from "@/components/AppMap";
import { getOrderById } from "@/lib/actions/orders.actions";
import { RiderRead } from "@/lib/actions/riders.actions";
import { connectRidersSSE, disconnectRidersSSE } from "@/lib/sse/riders.sse";
import { useAuthStore } from "@/store/auth-store";
import { useUserType } from "@/store/use-user-type";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function TrackOrderScreen() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams();
  const { accessToken } = useAuthStore();
  const { userType } = useUserType();
  const isRiderRole = userType === "rider";
  const [liveRiderData, setLiveRiderData] = useState<RiderRead | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => getOrderById(orderId as string),
    enabled: !!orderId,
  });

  useEffect(() => {
    if (accessToken && orderId && !isRiderRole) {
      connectRidersSSE(accessToken, orderId as string, (updatedRider) => {
        setLiveRiderData(updatedRider);
      });

      return () => {
        disconnectRidersSSE();
      };
    }
  }, [accessToken, orderId, isRiderRole]);

  if (isLoading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#D80606" />
      </View>
    );
  }

  if (!order) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <Text className="text-gray-500 font-body">
          Order track data not found
        </Text>
        <TouchableOpacity onPress={() => router.back()} className="mt-4">
          <Text className="text-primary font-body-bold">Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Determine who to show details for
  const displayUser = isRiderRole
    ? order.customer
    : order.rider && "account" in order.rider
      ? order.rider.account
      : order.rider;
  const userRoleLabel = isRiderRole ? "Customer" : "Rider";
  const userName = displayUser
    ? `${displayUser.first_name} ${displayUser.last_name}`
    : isRiderRole
      ? "Customer"
      : "Searching...";
  const userImage = displayUser?.image?.url;
  const phoneNumber = isRiderRole
    ? order.recipient_phone
    : order.rider && "account" in order.rider
      ? order.rider.account.phone_number
      : (order.rider as any)?.phone_number;

  const handleCall = () => {
    if (phoneNumber) {
      Linking.openURL(`tel:${phoneNumber}`);
    } else {
      Alert.alert("Error", "Phone number not available");
    }
  };

  const markers = [
    {
      id: "pickup",
      coordinate: {
        latitude: parseFloat(order.pickup_lat),
        longitude: parseFloat(order.pickup_lng),
      },
      title: "Pickup",
      pinColor: "blue",
    },
    {
      id: "dropoff",
      coordinate: {
        latitude: parseFloat(order.dropoff_lat),
        longitude: parseFloat(order.dropoff_lng),
      },
      title: "Delivery",
      pinColor: "green",
    },
  ];

  // Add rider marker if we have live data or order has a rider with location
  const riderLat =
    liveRiderData?.current_lat ||
    (order.rider && "current_lat" in order.rider
      ? parseFloat(String(order.rider.current_lat))
      : null);
  const riderLng =
    liveRiderData?.current_lng ||
    (order.rider && "current_lng" in order.rider
      ? parseFloat(String(order.rider.current_lng))
      : null);

  if (riderLat && riderLng) {
    markers.push({
      id: "rider",
      coordinate: {
        latitude: riderLat,
        longitude: riderLng,
      },
      title: "Rider Location",
      pinColor: "orange",
    });
  }

  const formatTime = (dateStr: string | null | undefined) => {
    if (!dateStr) return "--:--";
    return new Date(dateStr).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <View className="flex-1 bg-white">
      {/* Map Background */}
      <View className="absolute top-0 left-0 right-0 bottom-1/3">
        <AppMap
          markers={markers}
          initialRegion={{
            latitude: parseFloat(order.pickup_lat),
            longitude: parseFloat(order.pickup_lng),
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
          showsUserLocation={true}
        />
      </View>

      {/* Floating Header */}
      <View className="px-6 pt-14">
        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: "/history/[id]",
              params: { id: order.id },
            })
          }
          className="h-12 w-12 bg-white rounded-full items-center justify-center shadow-lg"
        >
          <Ionicons name="chevron-back" size={24} color="black" />
        </TouchableOpacity>

        <View className="items-center mt-4 gap-2">
          <Text
            className="text-xl font-heading-bold text-black bg-white/80 px-4 rounded-full"
            style={{ fontFamily: "NunitoSans_700Bold", fontSize: 20 }}
          >
            Track Order
          </Text>
          <Text
            className="text-sm font-body text-black bg-white/80 px-3 rounded-full"
            style={{ fontFamily: "NunitoSans_500Medium", fontSize: 16 }}
          >
            #{order.id.slice(0, 8)}
          </Text>
        </View>
      </View>

      {/* Bottom Card */}
      <View className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[40px] px-8 pt-8 pb-10 shadow-2xl">
        {/* User Info */}
        <View className="flex-row items-center justify-between mb-8">
          <View className="flex-row items-center">
            <View className="h-16 w-16 rounded-2xl overflow-hidden mr-4 bg-gray-100 items-center justify-center">
              {userImage ? (
                <Image
                  source={userImage}
                  style={{ width: "100%", height: "100%" }}
                />
              ) : (
                <Ionicons name="person" size={32} color="#D1D5DB" />
              )}
            </View>
            <View>
              <Text className="text-sm font-body text-gray-500">
                {userRoleLabel}
              </Text>
              <Text className="text-xl font-heading-bold text-black">
                {userName}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={handleCall}
            className="h-12 w-12 border border-gray-100 rounded-full items-center justify-center"
          >
            <Ionicons name="call-outline" size={24} color="black" />
          </TouchableOpacity>
        </View>

        {/* Status Progress Card */}
        <View className="bg-[#FFD700] p-6 rounded-[32px] mb-8">
          <Text className="text-xl font-heading-bold text-black">
            Order Status: {order.status.toUpperCase().split("_").join(" ")}
          </Text>
          <View className="h-[1px] bg-black/10 my-4" />

          <View className="flex-row items-center justify-between px-2">
            <View className="items-center">
              <View className="h-4 w-4 rounded-full bg-black" />
              <Text className="text-[10px] font-body-bold mt-1 text-black">
                {formatTime(order.requested_at)}
              </Text>
            </View>
            <View
              className={`flex-1 h-[2px] mx-1 ${order.accepted_at ? "bg-black" : "bg-black/20"}`}
            />
            <View className="items-center">
              <View
                className={`h-6 w-6 rounded-full items-center justify-center ${order.accepted_at ? "bg-black" : "bg-black/20"}`}
              >
                {order.accepted_at && (
                  <Ionicons name="checkmark" size={14} color="#FFD700" />
                )}
              </View>
              <Text className="text-[10px] font-body-bold mt-1 text-black">
                {formatTime(order.accepted_at)}
              </Text>
              <Text className="text-[10px] absolute -top-4 font-body-bold text-black">
                Pickup
              </Text>
            </View>
            <View
              className={`flex-1 h-[2px] mx-1 ${order.picked_up_at ? "bg-black" : "bg-black/20"}`}
            />
            <View className="items-center">
              <View
                className={`h-4 w-4 rounded-full ${order.picked_up_at ? "bg-black" : "bg-black/20"}`}
              />
              <Text className="text-[10px] font-body-bold mt-1 text-black">
                {formatTime(order.picked_up_at)}
              </Text>
            </View>
            <View
              className={`flex-1 h-[2px] mx-1 ${order.delivered_at ? "bg-black" : "bg-black/20"}`}
            />
            <View className="items-center">
              <View
                className={`h-4 w-4 rounded-full ${order.delivered_at ? "bg-black" : "bg-black/20"}`}
              />
              <Text className="text-[10px] font-body-bold mt-1 text-black">
                {formatTime(order.delivered_at)}
              </Text>
            </View>
          </View>
        </View>

        {/* Details */}
        <View className="space-y-4">
          <View className="flex-row items-center mb-4">
            <View className="h-8 w-8 rounded-full bg-blue-700 items-center justify-center border-4 border-blue-100 mr-4">
              <View className="h-1 s-1 rounded-full bg-white" />
            </View>
            <Text
              className="text-lg font-body-semibold text-black flex-1"
              numberOfLines={1}
            >
              {order.pickup_address}
            </Text>
          </View>

          <View className="flex-row items-center mb-4">
            <View className="h-8 w-8 rounded-full bg-oliveGreen items-center justify-center border-4 border-green-100 mr-4">
              <View className="h-1 w-1 rounded-full bg-white" />
            </View>
            <Text
              className="text-lg font-body-semibold text-black flex-1"
              numberOfLines={1}
            >
              {order.dropoff_address}
            </Text>
          </View>

          <View className="flex-row items-center pt-2">
            <Ionicons name="call" size={24} color="black" className="mr-5" />
            <Text className="text-lg font-body-semibold text-black">
              {phoneNumber || "No number"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
