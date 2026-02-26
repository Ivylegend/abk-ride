import { useUserType } from "@/store/use-user-type";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "./ui/button";

const CourierDeliverySheet = () => {
  const { userType } = useUserType();
  const isRider = userType === "rider";
  const [isExpanded, setIsExpanded] = useState(false);
  const insets = useSafeAreaInsets();

  const handleExpand = () => setIsExpanded(true);
  const handleCollapse = () => setIsExpanded(false);

  // Recent locations for the expanded view
  const recentLocations = [
    { id: "1", name: "54 Lambo Joseph Street", area: "Mainland, Lagos" },
    { id: "2", name: "54 Lambo Joseph Street", area: "Mainland, Lagos" },
    { id: "3", name: "54 Lambo Joseph Street", area: "Mainland, Lagos" },
  ];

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
          {/* Header */}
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
                  <View className="border border-gray-100 rounded-xl bg-white px-4 py-1 h-14 justify-center shadow-sm">
                    <TextInput
                      placeholder="Pick Up location"
                      placeholderTextColor="#9CA3AF"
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
                  <View className="border border-gray-100 rounded-xl bg-white px-4 py-1 h-14 justify-center shadow-sm">
                    <TextInput
                      placeholder="Drop Off"
                      placeholderTextColor="#9CA3AF"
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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
      }}
    >
      <View className="bg-white rounded-t-[40px] p-8 shadow-2xl">
        <Text className="text-2xl font-heading-bold text-black mb-6">
          {isRider ? "Available Orders" : "Courier Delivery"}
        </Text>

        {!isRider ? (
          <View>
            <View className="flex-row">
              <View className="items-center mr-4 pt-4">
                <View className="h-5 w-5 rounded-full bg-blue-700 border-4 border-blue-200" />
                <View className="w-[1px] h-16 border-l-2 border-dotted border-black my-1" />
                <View className="h-5 w-5 rounded-full bg-oliveGreen border-4 border-green-100" />
              </View>

              <View className="flex-1">
                <View className="mb-4">
                  <TouchableOpacity
                    onPress={handleExpand}
                    activeOpacity={1}
                    className="border border-gray-100 rounded-xl bg-white px-4 py-1 h-14 justify-center shadow-sm"
                  >
                    <Text className="font-body text-gray-400 text-base">
                      Pick Up location
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity className="flex-row items-center mt-2 self-end mr-2">
                    <Ionicons name="location" size={18} color="#0000FF" />
                    <Text className="text-blue-700 text-sm font-body-bold ml-1">
                      Current location
                    </Text>
                  </TouchableOpacity>
                </View>
                <View>
                  <TouchableOpacity
                    onPress={handleExpand}
                    activeOpacity={1}
                    className="border border-gray-100 rounded-xl bg-white px-4 py-1 h-14 justify-center shadow-sm"
                  >
                    <Text className="font-body text-gray-400 text-base">
                      Drop Off
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View className="flex-row items-center mt-6 mb-8 border border-gray-100 rounded-xl bg-white px-4 py-1 h-14 shadow-sm">
              <Ionicons name="call" size={24} color="black" className="mr-3" />
              <TextInput
                placeholder="Recipient Phone Number"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                className="flex-1 font-body text-black text-base"
              />
            </View>

            <Button
              title="Continue"
              className="h-16 bg-primary border-primary rounded-2xl"
              textStyle={{ fontSize: 18, fontFamily: "NunitoSans_700Bold" }}
              onPress={() => {}}
            />
          </View>
        ) : (
          <View className="items-center justify-center py-10">
            <MaterialIcons name="directions-bike" size={60} color="#D80606" />
            <Text className="text-gray-500 font-body-medium mt-4 text-center">
              Looking for nearby orders...
            </Text>
          </View>
        )}
        <View style={{ height: Math.max(insets.bottom, 20) }} />
      </View>
    </KeyboardAvoidingView>
  );
};

export default CourierDeliverySheet;
