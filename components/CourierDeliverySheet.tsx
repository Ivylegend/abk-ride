import { useUserType } from "@/store/use-user-type";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  SharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "./ui/button";

type DeliveryStep = "INPUT" | "READY" | "SEARCHING" | "FOUND" | "PAYMENT";

const CourierDeliverySheet = ({
  isMapInteracting,
}: {
  isMapInteracting?: SharedValue<number>;
}) => {
  const { userType } = useUserType();

  const isRider = userType === "rider";
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentStep, setCurrentStep] = useState<DeliveryStep>("INPUT");
  const insets = useSafeAreaInsets();

  // Form State
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [phone, setPhone] = useState("");

  const handleExpand = () => setIsExpanded(true);
  const handleCollapse = () => setIsExpanded(false);

  // Simulation logic: Go to READY when all fields are filled
  useEffect(() => {
    if (pickup && dropoff && phone && currentStep === "INPUT") {
      setCurrentStep("READY");
    } else if ((!pickup || !dropoff || !phone) && currentStep === "READY") {
      setCurrentStep("INPUT");
    }
  }, [pickup, dropoff, phone, currentStep]);

  const startSearching = () => {
    setCurrentStep("SEARCHING");
    // Simulate finding a courier after 3 seconds
    setTimeout(() => {
      setCurrentStep("FOUND");
    }, 3000);
  };

  const handleAccept = () => setCurrentStep("PAYMENT");
  const handleCancel = () => {
    setCurrentStep("INPUT");
    setPickup("");
    setDropoff("");
    setPhone("");
  };

  const recentLocations = [
    { id: "1", name: "Abeokuta St 8", area: "Mainland, Lagos" },
    { id: "2", name: "University Of Lagos, Akoka", area: "Mainland, Lagos" },
    { id: "3", name: "54 Lambo Joseph Street", area: "Mainland, Lagos" },
  ];

  const selectLocation = (name: string) => {
    if (!pickup) setPickup(name);
    else if (!dropoff) setDropoff(name);
    setIsExpanded(false);
  };

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: withSpring(isMapInteracting?.value ? 150 : 0, {
            damping: 20,
            stiffness: 90,
          }),
        },
      ],
    };
  });

  if (isExpanded) {
    return (
      <Animated.View
        entering={FadeIn}
        exiting={FadeOut}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "white",
          zIndex: 1000,
          paddingTop: insets.top,
        }}
      >
        <View className="flex-row items-center justify-between px-6 py-4">
          <TouchableOpacity onPress={handleCollapse} className="p-1">
            <Ionicons name="close" size={30} color="black" />
          </TouchableOpacity>
          <Text className="text-xl font-heading-bold text-black flex-1 text-center mr-8">
            Courier Delivery
          </Text>
        </View>

        <View className="px-6 mt-4">
          <View className="flex-row">
            <View className="items-center mr-4 pt-4">
              <View className="h-5 w-5 rounded-full bg-blue-700 border-4 border-blue-200" />
              <View className="w-[1px] h-16 border-l-2 border-dotted border-black my-1" />
              <View className="h-5 w-5 rounded-full bg-oliveGreen border-4 border-green-100" />
            </View>

            <View className="flex-1">
              <View className="mb-4">
                <View className="border border-[#D9D9D999] rounded-xl bg-white px-4 h-14 justify-center">
                  <TextInput
                    placeholder="Pick Up location"
                    placeholderTextColor="#9CA3AF"
                    value={pickup}
                    onChangeText={setPickup}
                    autoFocus
                    className="font-body text-black text-base"
                  />
                </View>
                <TouchableOpacity className="flex-row items-center mt-2 self-end mr-2">
                  <Ionicons name="location" size={18} color="#0000FF" />
                  <Text className="text-blue-700 text-sm font-body-bold ml-1">
                    Current location
                  </Text>
                </TouchableOpacity>
              </View>
              <View>
                <View className="border border-[#D9D9D999] rounded-xl bg-white px-4 h-14 justify-center">
                  <TextInput
                    placeholder="Drop Off"
                    placeholderTextColor="#9CA3AF"
                    value={dropoff}
                    onChangeText={setDropoff}
                    className="font-body text-black text-base"
                  />
                </View>
              </View>
            </View>
          </View>
        </View>

        <View className="h-[1px] bg-gray-100 mt-8 mx-6" />

        <ScrollView className="flex-1 px-6">
          {recentLocations.map((loc) => (
            <TouchableOpacity
              key={loc.id}
              onPress={() => selectLocation(loc.name)}
              className="flex-row items-center py-5 border-b border-gray-50"
            >
              <View className="w-12">
                <Ionicons name="time-outline" size={26} color="#9CA3AF" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-body-semibold text-black">
                  {loc.name}
                </Text>
                <Text className="text-sm font-body text-gray-400">
                  {loc.area}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>
    );
  }

  const isLocked = currentStep !== "INPUT" && currentStep !== "READY";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
      }}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <Animated.View
          className="bg-white rounded-t-[40px] p-8 shadow-2xl"
          style={animatedContainerStyle}
        >
          {/* Title Section */}
          <View className="mb-6">
            {currentStep === "SEARCHING" ? (
              <View>
                <Text className="text-2xl font-heading-bold text-black">
                  Searching For couriers nearby...
                </Text>
                <View className="mt-4 flex-row items-center">
                  <View className="mr-4">
                    <MaterialIcons
                      name="directions-bike"
                      size={44}
                      color="#D80606"
                    />
                  </View>
                  <ActivityIndicator size="small" color="#D80606" />
                </View>
              </View>
            ) : currentStep === "FOUND" || currentStep === "PAYMENT" ? (
              <View>
                <Text className="text-2xl font-heading-bold text-black mb-4">
                  Courier Found
                </Text>
                <View className="flex-row items-center bg-white p-2 rounded-2xl">
                  <View className="h-16 w-16 rounded-full overflow-hidden mr-4 bg-gray-100">
                    <Image
                      source="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop"
                      style={{ width: "100%", height: "100%" }}
                    />
                  </View>
                  <View>
                    <Text className="text-sm font-body text-gray-500">
                      Driver
                    </Text>
                    <Text className="text-xl font-heading-bold text-black">
                      Simon Olanrewaju
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              <Text className="text-2xl font-heading-bold text-black">
                {isRider ? "Available Orders" : "Courier Delivery"}
              </Text>
            )}
          </View>

          {!isRider ? (
            <View>
              {/* Tracking UI */}
              <View className="flex-row">
                <View className="items-center mr-4 pt-3">
                  <View className="h-5 w-5 rounded-full bg-blue-700 border-4 border-blue-200" />
                  <View className="w-[1px] h-10 border-l-2 border-dotted border-black my-1" />
                  <View className="h-5 w-5 rounded-full bg-oliveGreen border-4 border-green-100" />
                </View>

                <View className="flex-1">
                  <TouchableOpacity
                    onPress={handleExpand}
                    disabled={isLocked}
                    className="mb-4 justify-center h-14 border rounded-xl border-[#D9D9D999] px-2"
                  >
                    <Text
                      className={`text-lg font-heading-regular ${
                        pickup ? "text-black" : "text-gray-400"
                      }`}
                    >
                      {pickup || "Pick Up location"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleExpand}
                    disabled={isLocked}
                    className="justify-center h-14 border rounded-xl border-[#D9D9D999] px-2"
                  >
                    <Text
                      className={`text-lg font-heading-regular ${
                        dropoff ? "text-black" : "text-gray-400"
                      }`}
                    >
                      {dropoff || "Drop Off"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Phone Field */}
              <View className="flex-row items-center mt-6 mb-4">
                <Ionicons
                  name="call"
                  size={24}
                  color="black"
                  className="mr-3"
                />
                <TextInput
                  placeholder="Recipient Phone Number"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                  editable={!isLocked}
                  className={`flex-1 font-body text-lg border h-14 px-2 rounded-xl border-[#D9D9D999] pb-1 ${
                    isLocked ? "text-gray-500" : "text-black"
                  }`}
                />
              </View>

              {/* Vehicle Selection - Motorbike Card */}
              {(currentStep !== "INPUT" || (pickup && dropoff && phone)) && (
                <View className="bg-gray-50 p-5 rounded-2xl flex-row items-center justify-between mb-8">
                  <View className="flex-row items-center">
                    <View className="h-14 w-14 bg-white rounded-xl items-center justify-center mr-4 shadow-sm">
                      <MaterialIcons
                        name="directions-bike"
                        size={32}
                        color="#D80606"
                      />
                    </View>
                    <View>
                      <Text className="text-lg font-heading-bold text-black">
                        Motorbike
                      </Text>
                      <Text className="text-sm font-body text-gray-500">
                        12mins
                      </Text>
                    </View>
                  </View>
                  <Text className="text-xl font-heading-bold text-black">
                    N12,000
                  </Text>
                </View>
              )}

              {/* Action Buttons */}
              <View className="flex-row">
                {currentStep === "FOUND" ? (
                  <>
                    <TouchableOpacity
                      onPress={handleCancel}
                      className="flex-1 h-16 border-2 border-gray-200 rounded-2xl items-center justify-center mr-2"
                    >
                      <Text className="text-black font-heading-bold text-lg">
                        Cancel Order
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleAccept}
                      className="flex-1 h-16 bg-primary rounded-2xl items-center justify-center ml-2"
                    >
                      <Text className="text-white font-heading-bold text-lg">
                        Accept
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : currentStep === "PAYMENT" ? (
                  <>
                    <TouchableOpacity
                      onPress={() => setCurrentStep("INPUT")}
                      className="flex-1 h-16 border-2 border-gray-200 rounded-2xl items-center justify-center mr-2"
                    >
                      <Text className="text-black font-heading-bold text-lg">
                        Cash On Delivery
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {}}
                      className="flex-1 h-16 bg-primary rounded-2xl items-center justify-center ml-2"
                    >
                      <Text className="text-white font-heading-bold text-lg">
                        Make Payment
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <Button
                    title={
                      currentStep === "SEARCHING" ? "Searching..." : "Continue"
                    }
                    onPress={startSearching}
                    className={`h-16 flex-1 rounded-2xl ${
                      pickup && dropoff && phone ? "bg-primary" : "bg-gray-200"
                    }`}
                    textStyle={{
                      fontSize: 16,
                      fontFamily: "NunitoSans_700Bold",
                      color: pickup && dropoff && phone ? "white" : "#9CA3AF",
                    }}
                    disabled={
                      !pickup ||
                      !dropoff ||
                      !phone ||
                      currentStep === "SEARCHING"
                    }
                  />
                )}
              </View>
            </View>
          ) : (
            <View className="items-center justify-center py-10">
              <MaterialIcons name="directions-bike" size={60} color="#D80606" />
              <Text className="text-gray-500 font-body-medium mt-4 text-center">
                Looking for nearby orders...
              </Text>
            </View>
          )}
          {/* <View style={{ height: Math.max(insets.bottom, 20) }} /> */}
        </Animated.View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};

export default CourierDeliverySheet;
