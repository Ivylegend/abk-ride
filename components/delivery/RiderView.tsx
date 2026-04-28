import { OrderRead } from "@/lib/actions/orders.actions";
import {
  getMyRiderProfile,
  updateMyLocation,
} from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as Location from "expo-location";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Button from "../ui/button";
import SlideButton from "./SlideButton";

interface RiderViewProps {
  currentOrder: OrderRead | null;
  onAcceptOrder: (orderId: string) => void;
  onArrivePickup: (orderId: string) => void;
  onVerifyPickupOTP: (orderId: string, otp: string) => Promise<void>;
  onVerifyDropoffOTP: (orderId: string, otp: string) => Promise<void>;
}

type RiderStep =
  | "OFFLINE"
  | "ONLINE"
  | "INCOMING"
  | "ACCEPTED"
  | "ARRIVED"
  | "PICKED_UP";

const RiderView = ({
  currentOrder,
  onAcceptOrder,
  onArrivePickup,
  onVerifyPickupOTP,
  onVerifyDropoffOTP,
}: RiderViewProps) => {
  const queryClient = useQueryClient();
  const [activeStep, setActiveStep] = useState<RiderStep>("OFFLINE");
  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [otpValue, setOtpValue] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpType, setOtpType] = useState<"pickup" | "dropoff">("pickup");
  const [isVerifying, setIsVerifying] = useState(false);
  const otpInputs = React.useRef<(TextInput | null)[]>([]);

  const { data: riderProfile, isLoading: isProfileLoading } = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
  });

  const { mutate: toggleAvailability, isPending: isUpdatingAvailability } =
    useMutation({
      mutationFn: (data: {
        is_available: boolean;
        current_lat: number | null;
        current_lng: number | null;
      }) => updateMyLocation(data),
      onSuccess: (updatedProfile) => {
        queryClient.setQueryData(["riderProfile"], updatedProfile);
      },
    });

  useEffect(() => {
    if (currentOrder) {
      if (
        currentOrder.status === "searching" ||
        currentOrder.status === "rider_assigned"
      ) {
        setActiveStep("INCOMING");
      } else if (currentOrder.status === "accepted") {
        setActiveStep("ACCEPTED");
      } else if (
        currentOrder.status === "picked_up" ||
        currentOrder.status === "in_transit"
      ) {
        setActiveStep("PICKED_UP");
      }
    } else if (riderProfile) {
      setActiveStep(riderProfile.is_available ? "ONLINE" : "OFFLINE");
    }
  }, [currentOrder, riderProfile]);

  const handleToggleAvailability = async () => {
    if (!riderProfile) return;
    const newStatus = !riderProfile.is_available;

    let lat = null;
    let lng = null;

    if (newStatus) {
      // Fetch location only when going online
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Denied",
          "Permission to access location was denied. It is required to go online.",
        );
        return;
      }

      try {
        const location = await Location.getCurrentPositionAsync({});
        lat = location.coords.latitude;
        lng = location.coords.longitude;
      } catch {
        Alert.alert("Error", "Could not fetch current location.");
        return;
      }
    }

    toggleAvailability({
      is_available: newStatus,
      current_lat: lat,
      current_lng: lng,
    });
  };

  const handleVerifyOTP = async () => {
    const fullOtp = otpValue.join("");
    if (!currentOrder || fullOtp.length < 6) return;

    try {
      setIsVerifying(true);
      if (otpType === "pickup") {
        await onVerifyPickupOTP(currentOrder.id, fullOtp);
        setActiveStep("PICKED_UP");
      } else {
        await onVerifyDropoffOTP(currentOrder.id, fullOtp);
        setActiveStep("ONLINE");
      }
      setOtpModalVisible(false);
      setOtpValue(["", "", "", "", "", ""]);
    } catch (error) {
      Alert.alert("Verification Error", getErrorMessage(error));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleOtpChange = (text: string, index: number) => {
    const newOtp = [...otpValue];
    newOtp[index] = text.slice(-1); // Only keep the last character
    setOtpValue(newOtp);

    // Auto-focus next input
    if (text && index < 5) {
      otpInputs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otpValue[index] && index > 0) {
      otpInputs.current[index - 1]?.focus();
    }
  };

  if (isProfileLoading && !riderProfile) {
    return (
      <View className="py-10 items-center justify-center">
        <ActivityIndicator color="#3DC75A" />
      </View>
    );
  }

  const step = currentOrder
    ? activeStep
    : activeStep === "OFFLINE"
      ? "OFFLINE"
      : "ONLINE";

  if (step === "OFFLINE" || step === "ONLINE") {
    return (
      <View className="py-2">
        <View className="rounded-[28px] bg-surfaceGreen p-5">
          <Text className="font-body-semibold text-xs uppercase tracking-[2px] text-[#15803D]">
            Driver dashboard
          </Text>
          <Text className="mt-1 font-heading-bold text-[28px] text-[#111827]">
            {step === "ONLINE" ? "You’re live" : "Start taking trips"}
          </Text>
          <Text className="mt-2 font-body text-sm leading-5 text-[#4B5563]">
            Go online to receive ride and courier requests from customers nearby.
          </Text>
        </View>

        <View className="mt-5 flex-row justify-between rounded-[28px] border border-[#DCF3DF] bg-white px-5 py-6">
          <View>
            <Text className="text-gray-400 font-body mb-2 text-xs uppercase tracking-wider">
              Trips Completed
            </Text>
            <Text className="text-3xl font-heading-bold text-black">
              {riderProfile?.total_jobs || 0}
            </Text>
          </View>
          <View>
            <Text className="text-gray-400 font-body mb-2 text-xs uppercase tracking-wider">
              Online Hours
            </Text>
            <Text className="text-3xl font-heading-bold text-black">
              {riderProfile?.total_online_hours || 0}h
            </Text>
          </View>
        </View>

        <View className="mt-5 flex-row">
          <Button
            title={step === "OFFLINE" ? "Go Online" : "Go Offline"}
            onPress={handleToggleAvailability}
            isLoading={isUpdatingAvailability}
            className={
              step === "ONLINE" ? "bg-gray-200 flex-1" : "bg-primary flex-1"
            }
            textStyle={{
              color: step === "ONLINE" ? "black" : "white",
              fontFamily: "NunitoSans_700Bold",
            }}
          />
        </View>
      </View>
    );
  }

  if (step === "INCOMING") {
    return (
      <View className="py-2">
        <View className="rounded-[28px] bg-surfaceGreen p-5">
          <Text className="font-body-semibold text-xs uppercase tracking-[2px] text-[#15803D]">
            New request
          </Text>
          <Text className="mt-1 text-2xl font-heading-bold text-black">
            N{Number(currentOrder?.total_amount || 0).toLocaleString()} request
          </Text>
          <Text className="mt-2 font-body text-sm text-[#4B5563]">
            Review the route and verify pickup when you’re ready to start.
          </Text>
        </View>

        <View className="mt-5 rounded-[28px] border border-[#DCF3DF] bg-white p-5">
          <View className="flex-row mb-8">
          <View className="items-center mr-4 pt-1">
            <View className="h-4 w-4 rounded-full bg-primary" />
            <View className="w-[2px] h-8 rounded-full bg-[#DCFCE7] my-1" />
            <View className="h-4 w-4 rounded-full bg-darkGreen" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-body-semibold text-black mb-4">
              {currentOrder?.pickup_address}
            </Text>
            <Text className="text-base font-body-semibold text-black">
              {currentOrder?.dropoff_address}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center mb-8">
          <View className="h-12 w-12 rounded-full overflow-hidden mr-4 bg-gray-100">
            <Image
              source="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop"
              style={{ width: "100%", height: "100%" }}
            />
          </View>
          <View>
            <Text className="text-xs font-body text-gray-500">Customer</Text>
            <Text className="text-lg font-heading-bold text-black">
              Simon Olanrewaju
            </Text>
          </View>
        </View>
        </View>

        <Button
          title="Accept & Verify Pickup"
          onPress={() => {
            setOtpType("pickup");
            setOtpModalVisible(true);
          }}
          className="bg-primary h-16 rounded-2xl"
          textStyle={{ fontFamily: "NunitoSans_700Bold", color: "white" }}
        />
      </View>
    );
  }

  // Active Order States (Accepted, Arrived, Picked Up)
  return (
    <View className="py-2">
      <View className="rounded-[28px] bg-surfaceGreen p-5">
        <Text className="font-body-semibold text-xs uppercase tracking-[2px] text-[#15803D]">
          Active trip
        </Text>
        <Text className="mt-1 font-heading-bold text-[28px] text-[#111827]">
          Keep the journey moving
        </Text>
      </View>

      <View className="mt-5 flex-row items-center justify-between rounded-[28px] border border-[#DCF3DF] bg-white p-5">
        <View className="flex-row items-center">
          <View className="h-14 w-14 rounded-full overflow-hidden mr-4 bg-gray-100">
            <Image
              source="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop"
              style={{ width: "100%", height: "100%" }}
            />
          </View>
          <View>
            <Text className="text-xs font-body text-gray-500">Customer</Text>
            <Text className="text-lg font-heading-bold text-black">
              Simon Olanrewaju
            </Text>
          </View>
        </View>

        <TouchableOpacity className="h-12 w-12 rounded-full border border-gray-200 items-center justify-center">
          <Ionicons name="call-outline" size={24} color="black" />
        </TouchableOpacity>
      </View>

      <View className="mt-5 flex-row rounded-[28px] border border-[#DCF3DF] bg-white p-5 mb-10">
        <View className="items-center mr-4 pt-1">
          <View className="h-4 w-4 rounded-full bg-primary" />
          <View className="w-[2px] h-8 rounded-full bg-[#DCFCE7] my-1" />
          <View className="h-4 w-4 rounded-full bg-darkGreen" />
        </View>
        <View className="flex-1">
          <Text
            className="text-base font-body-semibold text-black mb-4"
            numberOfLines={1}
          >
            {currentOrder?.pickup_address}
          </Text>
          <Text
            className="text-base font-body-semibold text-black"
            numberOfLines={1}
          >
            {currentOrder?.dropoff_address}
          </Text>
        </View>
      </View>

      {step === "ACCEPTED" && (
        <Button
          title="Arrive Pickup"
          onPress={() => {
            onArrivePickup(currentOrder?.id || "mock-id");
            setActiveStep("ARRIVED");
          }}
          className="bg-primary h-16 rounded-2xl"
          textStyle={{ fontFamily: "NunitoSans_700Bold", color: "white" }}
        />
      )}

      {step === "ARRIVED" && (
        <View className="items-center">
          <SlideButton
            title="Slide to Pick up"
            onComplete={() => {
              setOtpType("pickup");
              setOtpModalVisible(true);
            }}
          />
        </View>
      )}

      {step === "PICKED_UP" && (
        <View className="items-center">
          <SlideButton
            title="Slide to Drop Off"
            onComplete={() => {
              setOtpType("dropoff");
              setOtpModalVisible(true);
            }}
          />
        </View>
      )}

      {/* OTP Modal */}
      <Modal
        visible={otpModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setOtpModalVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
          <View className="bg-white w-full rounded-t-[40px] px-8 pt-8 pb-12 shadow-2xl">
            <View className="items-center mb-8">
              <View className="w-12 h-1.5 bg-gray-200 rounded-full mb-6" />
              <Text className="text-2xl font-heading-bold text-black mb-2 text-center">
                Verify {otpType === "pickup" ? "Pickup" : "Delivery"}
              </Text>
              <Text className="text-gray-500 font-body text-center mb-10 px-4">
                Enter the 6-digit security code provided by the{" "}
                {otpType === "pickup" ? "customer" : "receiver"}.
              </Text>

              <View className="flex-row justify-between w-full mb-10">
                {otpValue.map((digit: string, index: number) => (
                  <View
                    key={index}
                    className={`w-11 h-16 border-2 rounded-2xl items-center justify-center bg-gray-50 ${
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
                      Verify
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default RiderView;
