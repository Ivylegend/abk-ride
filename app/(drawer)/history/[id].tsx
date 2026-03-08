import AppMap from "@/components/AppMap";
import { getOrderById } from "@/lib/actions/orders.actions";
import { useUserType } from "@/store/use-user-type";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OrderDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { userType } = useUserType();
  const isRider = userType === "rider";

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", id],
    queryFn: () => getOrderById(id as string),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#D80606" />
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <Text className="text-gray-500 font-body">Order not found</Text>
        <TouchableOpacity onPress={() => router.back()} className="mt-4">
          <Text className="text-primary font-body-bold">Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isOngoing = [
    "searching",
    "rider_assigned",
    "accepted",
    "picked_up",
    "in_transit",
  ].includes(order.status);

  // Dynamic Profile Image (other person)
  const otherUserImage = isRider
    ? order.customer?.image?.url
    : order.rider?.account?.image?.url;

  const handleCall = () => {
    const phoneNumber = isRider
      ? order.recipient_phone
      : order.rider?.account?.phone_number;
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

  const initialRegion = {
    latitude:
      (parseFloat(order.pickup_lat) + parseFloat(order.dropoff_lat)) / 2,
    longitude:
      (parseFloat(order.pickup_lng) + parseFloat(order.dropoff_lng)) / 2,
    latitudeDelta:
      Math.abs(parseFloat(order.pickup_lat) - parseFloat(order.dropoff_lat)) *
      2,
    longitudeDelta:
      Math.abs(parseFloat(order.pickup_lng) - parseFloat(order.dropoff_lng)) *
      2,
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity
          onPress={() => router.push("/history")}
          className="p-1"
        >
          <Ionicons name="chevron-back" size={28} color="black" />
        </TouchableOpacity>
        <View className="flex-1 items-center">
          <Text
            className="text-xl font-heading-bold text-black text-center"
            numberOfLines={1}
          >
            {isOngoing ? "Ongoing Delivery" : "Order Summary"}
          </Text>
          <Text className="text-xs font-body text-gray-500">
            {new Date(order.created_at).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </Text>
        </View>
        <View className="h-10 w-10 rounded-full overflow-hidden bg-gray-100 items-center justify-center">
          {otherUserImage ? (
            <Image
              source={otherUserImage}
              style={{ width: "100%", height: "100%" }}
            />
          ) : (
            <Ionicons name="person" size={24} color="#D1D5DB" />
          )}
        </View>
      </View>

      <ScrollView className="flex-1">
        {/* Real Map */}
        <View className="mx-6 h-48 bg-gray-100 rounded-3xl overflow-hidden mt-4">
          <AppMap
            markers={markers}
            routeCoordinates={markers.map((m) => m.coordinate)}
            initialRegion={initialRegion}
            scrollEnabled={false}
            zoomEnabled={false}
          />
        </View>

        {/* Locations */}
        <View className="px-6 mt-8">
          <View className="flex-row">
            <View className="items-center mr-4 pt-1">
              <View className="h-4 w-4 rounded-full bg-blue-700 border-2 border-white shadow-sm" />
              <View className="w-[1px] h-10 border-l border-dashed border-gray-400 my-1" />
              <View className="h-4 w-4 rounded-full bg-oliveGreen border-2 border-white shadow-sm" />
            </View>
            <View className="flex-1">
              <View className="flex-row justify-between mb-8">
                <Text
                  className="text-lg font-body-semibold text-black flex-1 mr-2"
                  numberOfLines={2}
                >
                  {order.pickup_address}
                </Text>
                <Text className="text-sm font-body text-gray-400">
                  {new Date(order.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text
                  className="text-lg font-body-semibold text-black flex-1 mr-2"
                  numberOfLines={2}
                >
                  {order.dropoff_address}
                </Text>
                <View className="items-end">
                  <Text className="text-sm font-body text-gray-400">
                    {order.delivered_at
                      ? new Date(order.delivered_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "--:--"}
                  </Text>
                  {isOngoing && (
                    <View className="bg-[#A7EB0733] px-2 py-0.5 rounded-full mt-1">
                      <Text className="text-[10px] text-[#A7EB07] font-body-bold">
                        {order.status.charAt(0).toUpperCase() +
                          order.status.slice(1)}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>
        </View>

        <View className="h-[1px] bg-gray-50 mt-10 mx-6" />

        {/* Payment */}
        <View className="px-6 mt-6">
          <Text className="text-xl font-heading-bold text-black mb-4">
            Payment{" "}
            {order.payment_method
              ? `(${order.payment_method.replace(/_/g, " ")})`
              : ""}
          </Text>
          <View className="flex-row justify-between mb-4">
            <Text className="text-sm font-body text-gray-500">
              Delivery Fee
            </Text>
            <Text className="text-sm font-body-semibold text-black">
              N{Number(order.delivery_fee || 0).toLocaleString()}
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-lg font-heading-bold text-black">Total</Text>
            <Text className="text-lg font-heading-bold text-black">
              N
              {Number(
                order.total_amount || order.delivery_fee || 0,
              ).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View className="px-6 mt-12 mb-8">
          {isOngoing ? (
            <>
              <TouchableOpacity
                onPress={handleCall}
                className="h-16 bg-gray-50 rounded-2xl items-center justify-center mb-4"
              >
                <Text className="text-black font-heading-bold text-lg">
                  {isRider ? "Call Receiver" : "Call Rider"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/history/track",
                    params: { orderId: order.id },
                  })
                }
                className="h-16 bg-gray-50 rounded-2xl items-center justify-center"
              >
                <Text className="text-black font-heading-bold text-lg">
                  Track Order
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity className="h-16 bg-gray-50 rounded-2xl items-center justify-center mb-4">
                <Text className="text-black font-heading-bold text-lg">
                  Rebook
                </Text>
              </TouchableOpacity>
              <TouchableOpacity className="h-16 bg-gray-50 rounded-2xl items-center justify-center">
                <Text className="text-black font-heading-bold text-lg">
                  Give a Review
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
