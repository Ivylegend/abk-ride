import AppMap from "@/components/AppMap";
import {
  getOrderById,
  verifyDropoffOtpAndCompleted,
  verifyPickupOtpAndInTransit,
} from "@/lib/actions/orders.actions";
import { getErrorMessage } from "@/lib/client";
import { useUserType } from "@/store/use-user-type";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OrderDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { userType } = useUserType();
  const isRider = userType === "rider";

  const {
    data: order,
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["order", id],
    queryFn: () => getOrderById(id as string),
    enabled: !!id,
  });

  const queryClient = useQueryClient();
  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [otpValue, setOtpValue] = useState<string[]>(["", "", "", "", "", ""]);
  const [isVerifying, setIsVerifying] = useState(false);
  const otpInputs = React.useRef<(TextInput | null)[]>([]);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#3DC75A" />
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
    : order.rider && "account" in order.rider
      ? order.rider.account.image?.url
      : (order.rider as any)?.image?.url;

  const handleCall = () => {
    const phoneNumber = isRider
      ? order.recipient_phone
      : order.rider && "account" in order.rider
        ? order.rider.account.phone_number
        : (order.rider as any)?.phone_number;
    if (phoneNumber) {
      Linking.openURL(`tel:${phoneNumber}`);
    } else {
      Alert.alert("Error", "Phone number not available");
    }
  };

  const handleVerifyOTP = async () => {
    const fullOtp = otpValue.join("");
    if (!order || fullOtp.length < 6) {
      Alert.alert("Error", "Please enter the full 6-digit code.");
      return;
    }

    try {
      setIsVerifying(true);
      const isPickup =
        order.status === "accepted" || order.status === "rider_assigned";

      if (isPickup) {
        await verifyPickupOtpAndInTransit(order.id, fullOtp);
        Alert.alert("Success", "Pickup verified! The order is now in transit.");
      } else {
        await verifyDropoffOtpAndCompleted(order.id, fullOtp);
        Alert.alert("Success", "Delivery completed successfully!");
      }

      // Invalidate all order-related queries
      queryClient.invalidateQueries({ queryKey: ["order"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["riderProfile"] });

      setOtpModalVisible(false);
      setOtpValue(["", "", "", "", "", ""]);
    } catch (error) {
      Alert.alert(
        "Verification Error",
        getErrorMessage(error) || "Failed to verify code",
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleOtpChange = (text: string, index: number) => {
    const newOtp = [...otpValue];
    newOtp[index] = text.slice(-1);
    setOtpValue(newOtp);

    if (text && index < 5) {
      otpInputs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otpValue[index] && index > 0) {
      otpInputs.current[index - 1]?.focus();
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

      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor="#3DC75A"
          />
        }
      >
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
                    <View className="bg-[#A7EB0733] px-3 py-1 rounded-full mt-2">
                      <Text className="text-[10px] text-[#5D8200] font-body-bold">
                        {order.status.charAt(0).toUpperCase() +
                          order.status.slice(1).replace(/_/g, " ")}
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
                className="h-16 bg-gray-50 rounded-2xl items-center justify-center mb-4"
              >
                <Text className="text-black font-heading-bold text-lg">
                  Track Order
                </Text>
              </TouchableOpacity>
              {isRider &&
                [
                  "accepted",
                  "rider_assigned",
                  "in_transit",
                  "picked_up",
                ].includes(order.status) && (
                  <TouchableOpacity
                    onPress={() => setOtpModalVisible(true)}
                    className="h-16 bg-primary rounded-2xl items-center justify-center"
                  >
                    <Text className="text-white font-heading-bold text-lg">
                      {["accepted", "rider_assigned"].includes(order.status)
                        ? "Verify Pickup"
                        : "Verify Dropoff"}
                    </Text>
                  </TouchableOpacity>
                )}
            </>
          ) : (
            <>
              {/* <TouchableOpacity className="h-16 bg-gray-50 rounded-2xl items-center justify-center mb-4">
                <Text className="text-black font-heading-bold text-lg">
                  Rebook
                </Text>
              </TouchableOpacity> */}
              <TouchableOpacity className="h-16 bg-gray-50 rounded-2xl items-center justify-center">
                <Text className="text-black font-heading-bold text-lg">
                  Give a Review
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={otpModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setOtpModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "flex-end",
            }}
          >
            <View className="bg-white rounded-t-[40px] px-8 pt-8 pb-12 shadow-2xl">
              <View className="items-center mb-8">
                <View className="w-12 h-1.5 bg-gray-200 rounded-full mb-6" />
                <Text className="text-2xl font-heading-bold text-black mb-2 text-center">
                  {["accepted", "rider_assigned"].includes(order.status)
                    ? "Confirm Pickup"
                    : "Confirm Delivery"}
                </Text>
                <Text className="text-gray-500 font-body text-center mb-10 px-4">
                  {["accepted", "rider_assigned"].includes(order.status)
                    ? "Enter the 6-digit security code from the sender to verify pickup."
                    : "Enter the 6-digit security code from the receiver to complete this delivery."}
                </Text>

                <View className="flex-row justify-between w-full mb-10">
                  {otpValue.map((digit: string, index: number) => (
                    <View
                      key={index}
                      className={`w-14 h-16 border-2 rounded-2xl items-center justify-center bg-gray-50 ${
                        digit ? "border-primary" : "border-gray-100"
                      }`}
                    >
                      <TextInput
                        ref={(el) => {
                          otpInputs.current[index] = el;
                        }}
                        value={digit}
                        onChangeText={(text: string) =>
                          handleOtpChange(text, index)
                        }
                        onKeyPress={(e: any) => handleOtpKeyPress(e, index)}
                        keyboardType="number-pad"
                        maxLength={1}
                        className="text-2xl font-heading-bold text-black text-center w-full"
                        autoFocus={index === 0}
                      />
                    </View>
                  ))}
                </View>

                <View className="flex-row w-full gap-4">
                  <TouchableOpacity
                    onPress={() => {
                      setOtpModalVisible(false);
                      setOtpValue(["", "", "", "", "", ""]);
                    }}
                    className="flex-1 h-16 border-2 border-gray-100 rounded-2xl items-center justify-center"
                  >
                    <Text className="text-gray-400 font-heading-bold text-lg">
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleVerifyOTP}
                    disabled={otpValue.some((d: string) => !d) || isVerifying}
                    className={`flex-[2] h-16 rounded-2xl items-center justify-center ${
                      otpValue.every((d: string) => d)
                        ? "bg-primary"
                        : "bg-gray-200"
                    }`}
                  >
                    {isVerifying ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text className="text-white font-heading-bold text-lg">
                        Finish
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
