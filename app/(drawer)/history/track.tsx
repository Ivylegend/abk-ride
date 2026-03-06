import { getOrderById } from "@/lib/actions/orders.actions";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";

export default function TrackOrderScreen() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams();

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => getOrderById(orderId as string),
    enabled: !!orderId,
  });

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

  return (
    <View className="flex-1 bg-white">
      {/* Map Background */}
      <View className="absolute top-0 left-0 right-0 bottom-1/2">
        <Image
          source="https://maps.googleapis.com/maps/api/staticmap?center=6.5244,3.3792&zoom=14&size=600x800&key=YOUR_API_KEY"
          style={{ width: "100%", height: "100%" }}
        />
      </View>

      {/* Floating Header */}
      <View className="px-6 pt-14">
        <TouchableOpacity
          onPress={() => router.back()}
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
        {/* Driver Info */}
        <View className="flex-row items-center justify-between mb-8">
          <View className="flex-row items-center">
            <View className="h-16 w-16 rounded-2xl overflow-hidden mr-4 bg-gray-100">
              <Image
                source="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop"
                style={{ width: "100%", height: "100%" }}
              />
            </View>
            <View>
              <Text className="text-sm font-body text-gray-500">Rider</Text>
              <Text className="text-xl font-heading-bold text-black">
                {order.rider_id
                  ? `Rider ${order.rider_id.split("-")[0]}`
                  : "Searching..."}
              </Text>
            </View>
          </View>
          <TouchableOpacity className="h-12 w-12 border border-gray-100 rounded-full items-center justify-center">
            <Ionicons name="call-outline" size={24} color="black" />
          </TouchableOpacity>
        </View>

        {/* Yellow Progress Card */}
        <View className="bg-[#FFD700] p-6 rounded-[32px] mb-8">
          <Text className="text-xl font-heading-bold text-black">
            Order Status: {order.status.toUpperCase()}
          </Text>
          <View className="h-[1px] bg-black/10 my-4" />

          <View className="flex-row items-center justify-between px-2">
            <View className="items-center">
              <View className="h-4 w-4 rounded-full bg-black" />
              <Text className="text-[10px] font-body-bold mt-1 text-black">
                09:03
              </Text>
            </View>
            <View className="flex-1 h-[2px] bg-black mx-1" />
            <View className="items-center">
              <View className="h-6 w-6 rounded-full bg-black items-center justify-center">
                <Ionicons name="checkmark" size={14} color="#FFD700" />
              </View>
              <Text className="text-[10px] font-body-bold mt-1 text-black">
                09:11
              </Text>
              <Text className="text-[10px] absolute -top-4 font-body-bold text-black">
                Pickup
              </Text>
            </View>
            <View className="flex-1 h-[2px] bg-gray-400 mx-1" />
            <View className="items-center">
              <View className="h-4 w-4 rounded-full bg-gray-400" />
            </View>
            <View className="flex-1 h-[2px] bg-gray-400 mx-1" />
            <View className="items-center">
              <View className="h-4 w-4 rounded-full bg-gray-400" />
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
              {order.recipient_phone}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
