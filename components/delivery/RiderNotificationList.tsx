import { postJobBid } from "@/lib/actions/job-bids.actions";
import { getErrorMessage } from "@/lib/client";
import { useRealtime } from "@/providers/RealtimeProvider";
import { useUserType } from "@/store/use-user-type";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeInUp, FadeOutUp, Layout } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const RiderNotificationList = () => {
  const insets = useSafeAreaInsets();
  const { userType } = useUserType();
  const { orders } = useRealtime();
  const [loadingOrderId, setLoadingOrderId] = useState<string | null>(null);

  if (userType !== "rider") return null;

  // Filter for orders that are currently in "searching" state
  const availableOrders = orders.filter((o) => o.status === "searching");

  if (availableOrders.length === 0) return null;

  const handleBid = async (orderId: string) => {
    try {
      setLoadingOrderId(orderId);
      await postJobBid(orderId);
      Alert.alert("Success", "Bid placed! Waiting for customer to accept.");
    } catch (error) {
      Alert.alert("Error", getErrorMessage(error));
    } finally {
      setLoadingOrderId(null);
    }
  };

  return (
    <View
      style={{
        position: "absolute",
        top: insets.top + 70, // Below the menu button
        left: 20,
        right: 20,
        zIndex: 2000,
        maxHeight: 400,
      }}
      pointerEvents="box-none"
    >
      <ScrollView showsVerticalScrollIndicator={false} pointerEvents="box-none">
        {availableOrders.map((order) => (
          <Animated.View
            key={order.id}
            entering={FadeInUp}
            exiting={FadeOutUp}
            layout={Layout.springify()}
            className="bg-white rounded-2xl p-4 mb-3 shadow-xl border border-gray-100"
          >
            <View className="flex-row justify-between items-start mb-3">
              <View className="flex-row items-center">
                <View className="h-10 w-10 bg-primary/10 rounded-full items-center justify-center mr-3">
                  <MaterialIcons
                    name="directions-bike"
                    size={24}
                    color="#D80606"
                  />
                </View>
                <View>
                  <Text className="text-gray-400 text-[10px] uppercase font-body-bold">
                    Incoming Order
                  </Text>
                  <Text className="text-black font-heading-bold text-lg">
                    N{Number(order.total_amount || 0).toLocaleString()}
                  </Text>
                </View>
              </View>
              <View className="bg-green-50 px-2 py-1 rounded-lg">
                <Text className="text-green-600 text-[10px] font-body-bold">
                  NEW
                </Text>
              </View>
            </View>

            <View className="flex-row mb-4">
              <View className="items-center mr-3 pt-1">
                <View className="h-2 w-2 rounded-full bg-blue-700" />
                <View className="w-[1px] h-4 border-l border-dashed border-gray-300 my-0.5" />
                <View className="h-2 w-2 rounded-full bg-green-600" />
              </View>
              <View className="flex-1">
                <Text
                  className="text-xs font-body text-gray-500 mb-1"
                  numberOfLines={1}
                >
                  {order.pickup_address}
                </Text>
                <Text
                  className="text-xs font-body text-gray-500"
                  numberOfLines={1}
                >
                  {order.dropoff_address}
                </Text>
              </View>
            </View>

            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => handleBid(order.id)}
                disabled={loadingOrderId === order.id}
                className="flex-1 bg-primary h-12 rounded-xl items-center justify-center flex-row"
              >
                {loadingOrderId === order.id ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <>
                    <Text className="text-white font-heading-bold mr-2">
                      Accept
                    </Text>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={18}
                      color="white"
                    />
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                className="h-12 w-12 bg-gray-100 rounded-xl items-center justify-center"
                onPress={() => {
                  // Logic to ignore/hide locally could go here if we tracked hidden orders
                }}
              >
                <Ionicons name="close-outline" size={24} color="gray" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
};

export default RiderNotificationList;
