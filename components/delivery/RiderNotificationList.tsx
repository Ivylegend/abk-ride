import { postJobBid } from "@/lib/actions/job-bids.actions";
import { OrderRead } from "@/lib/actions/orders.actions";
import { getErrorMessage } from "@/lib/client";
import { useRealtime } from "@/providers/RealtimeProvider";
import { useUserType } from "@/store/use-user-type";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeInUp,
  FadeOutUp,
  Layout,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TIMEOUT_DURATION = 10000; // 10 seconds

interface OrderNotificationCardProps {
  order: OrderRead;
  onDismiss: (id: string) => void;
  handleBid: (id: string) => void;
  loadingOrderId: string | null;
}

const OrderNotificationCard = ({
  order,
  onDismiss,
  handleBid,
  loadingOrderId,
}: OrderNotificationCardProps) => {
  const progress = useSharedValue(1);

  useEffect(() => {
    progress.value = withTiming(0, { duration: TIMEOUT_DURATION });
    const timer = setTimeout(() => {
      onDismiss(order.id);
    }, TIMEOUT_DURATION);

    return () => clearTimeout(timer);
  }, [order.id, onDismiss, progress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <Animated.View
      entering={FadeInUp}
      exiting={FadeOutUp}
      layout={Layout.springify()}
      className="bg-white rounded-2xl mb-3 shadow-xl border border-gray-100 overflow-hidden"
    >
      <View className="p-4">
        <View className="flex-row justify-between items-start mb-3">
          <View className="flex-row items-center">
            <View className="h-10 w-10 bg-primary/10 rounded-full items-center justify-center mr-3">
              <MaterialIcons name="directions-bike" size={24} color="#D80606" />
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
            <Text className="text-xs font-body text-gray-500" numberOfLines={1}>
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
            onPress={() => onDismiss(order.id)}
          >
            <Ionicons name="close-outline" size={24} color="gray" />
          </TouchableOpacity>
        </View>
      </View>
      <View className="h-1.5 bg-gray-100 w-full">
        <Animated.View className="h-full bg-primary" style={progressStyle} />
      </View>
    </Animated.View>
  );
};

const RiderNotificationList = () => {
  const insets = useSafeAreaInsets();
  const { userType } = useUserType();
  const { orders } = useRealtime();

  const [loadingOrderId, setLoadingOrderId] = useState<string | null>(null);
  const [dismissedOrderIds, setDismissedOrderIds] = useState<string[]>([]);

  const handleDismiss = useCallback((id: string) => {
    setDismissedOrderIds((prev) => [...prev, id]);
  }, []);

  const handleBid = useCallback(
    async (orderId: string) => {
      try {
        setLoadingOrderId(orderId);
        await postJobBid(orderId);
        Alert.alert("Success", "Bid placed! Waiting for customer to accept.");
        handleDismiss(orderId);
      } catch (error) {
        Alert.alert("Error", getErrorMessage(error));
      } finally {
        setLoadingOrderId(null);
      }
    },
    [handleDismiss],
  );

  // Early returns ONLY AFTER all hooks have been called
  if (userType !== "rider") return null;

  const availableOrders = orders.filter(
    (o) => o.status === "searching" && !dismissedOrderIds.includes(o.id),
  );

  if (availableOrders.length === 0) return null;

  return (
    <View
      style={{
        position: "absolute",
        top: insets.top + 70,
        left: 20,
        right: 20,
        zIndex: 2000,
        maxHeight: 400,
      }}
      pointerEvents="box-none"
    >
      <ScrollView showsVerticalScrollIndicator={false} pointerEvents="box-none">
        {availableOrders.map((order) => (
          <OrderNotificationCard
            key={order.id}
            order={order}
            onDismiss={handleDismiss}
            handleBid={handleBid}
            loadingOrderId={loadingOrderId}
          />
        ))}
      </ScrollView>
    </View>
  );
};

export default RiderNotificationList;
