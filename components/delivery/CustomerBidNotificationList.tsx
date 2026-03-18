import { JobBidResponse } from "@/lib/actions/job-bids.actions";
import { acceptOrderBid } from "@/lib/actions/orders.actions";
import { getErrorMessage } from "@/lib/client";
import { useRealtime } from "@/providers/RealtimeProvider";
import { useDeliveryStore } from "@/store/use-delivery-store";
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

interface BidNotificationCardProps {
  bid: JobBidResponse;
  onDismiss: (id: string) => void;
  handleAccept: (orderId: string, bidId: string) => void;
  loadingBidId: string | null;
}

const BidNotificationCard = ({
  bid,
  onDismiss,
  handleAccept,
  loadingBidId,
}: BidNotificationCardProps) => {
  const progress = useSharedValue(1);

  useEffect(() => {
    progress.value = withTiming(0, { duration: TIMEOUT_DURATION });
    const timer = setTimeout(() => {
      onDismiss(bid.id);
    }, TIMEOUT_DURATION);

    return () => clearTimeout(timer);
  }, [bid.id, onDismiss, progress]);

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
              <MaterialIcons name="directions-bike" size={24} color="#3DC75A" />
            </View>
            <View>
              <Text className="text-gray-400 text-[10px] uppercase font-body-bold">
                New Bid Received
              </Text>
              <Text className="text-black font-heading-bold text-lg">
                Courier {bid.rider_id.split("-")[0]}
              </Text>
            </View>
          </View>
          <View className="bg-green-50 px-2 py-1 rounded-lg">
            <Text className="text-green-600 text-[10px] font-body-bold">
              NEW
            </Text>
          </View>
        </View>

        <View className="flex-row gap-2 mt-2">
          <TouchableOpacity
            onPress={() => handleAccept(bid.order_id, bid.id)}
            disabled={loadingBidId === bid.id}
            className="flex-1 bg-primary h-12 rounded-xl items-center justify-center flex-row"
          >
            {loadingBidId === bid.id ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <Text className="text-white font-heading-bold mr-2">
                  Accept Bid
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
            onPress={() => onDismiss(bid.id)}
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

const CustomerBidNotificationList = () => {
  const insets = useSafeAreaInsets();
  const { userType } = useUserType();
  const { jobBids } = useRealtime();

  const [loadingBidId, setLoadingBidId] = useState<string | null>(null);
  const [dismissedBidIds, setDismissedBidIds] = useState<string[]>([]);

  const { setCurrentStep, setActiveOrder } = useDeliveryStore();

  const handleDismiss = useCallback((id: string) => {
    setDismissedBidIds((prev) => [...prev, id]);
  }, []);

  const handleAccept = useCallback(
    async (orderId: string, bidId: string) => {
      try {
        setLoadingBidId(bidId);
        const updatedOrder = await acceptOrderBid(orderId, bidId);
        setActiveOrder(updatedOrder);
        setCurrentStep("PAYMENT");
        handleDismiss(bidId);
      } catch (error) {
        Alert.alert("Error", getErrorMessage(error));
      } finally {
        setLoadingBidId(null);
      }
    },
    [handleDismiss, setCurrentStep, setActiveOrder],
  );

  // Early returns ONLY AFTER all hooks have been called
  if (userType === "rider") return null;

  const availableBids = jobBids.filter(
    (b) => b.status === "pending" && !dismissedBidIds.includes(b.id),
  );

  if (availableBids.length === 0) return null;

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
        {availableBids.map((bid) => (
          <BidNotificationCard
            key={bid.id}
            bid={bid}
            onDismiss={handleDismiss}
            handleAccept={handleAccept}
            loadingBidId={loadingBidId}
          />
        ))}
      </ScrollView>
    </View>
  );
};

export default CustomerBidNotificationList;
