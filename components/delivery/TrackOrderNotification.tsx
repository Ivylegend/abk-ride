import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import Animated, {
  FadeInUp,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

interface TrackOrderNotificationProps {
  onDismiss: () => void;
}

const TIMEOUT_DURATION = 8000; // 8 seconds

const TrackOrderNotification = ({ onDismiss }: TrackOrderNotificationProps) => {
  const router = useRouter();
  const progress = useSharedValue(1);

  useEffect(() => {
    progress.value = withTiming(0, { duration: TIMEOUT_DURATION });
    const timer = setTimeout(() => {
      onDismiss();
    }, TIMEOUT_DURATION);

    return () => clearTimeout(timer);
  }, [onDismiss, progress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const handlePress = () => {
    onDismiss();
    router.push("/history");
  };

  return (
    <Animated.View
      entering={FadeInUp}
      exiting={FadeOutUp}
      className="bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden mx-5"
    >
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.9}
        className="p-4"
      >
        <View className="flex-row items-center">
          <View className="h-10 w-10 bg-green-100 rounded-full items-center justify-center mr-3">
            <Ionicons name="map" size={20} color="#5D8200" />
          </View>
          <View className="flex-1">
            <Text className="text-black font-heading-bold text-base leading-tight">
              Order Activated!
            </Text>
            <Text className="text-gray-500 font-body text-xs mt-0.5">
              Click here to track your delivery in Ride History.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
        </View>
      </TouchableOpacity>
      <View className="h-1 bg-gray-50 w-full">
        <Animated.View className="h-full bg-green-500" style={progressStyle} />
      </View>
    </Animated.View>
  );
};

export default TrackOrderNotification;
