import Button from "@/components/ui/button";
import { useUserType } from "@/store/use-user-type";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useNavigation } from "expo-router";
import React from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { userType } = useUserType();
  const isRider = userType === "rider";

  return (
    <View className="flex-1 bg-gray-100">
      {/* Mock Map Background */}
      <View
        style={StyleSheet.absoluteFill}
        className="bg-gray-300 items-center justify-center"
      >
        <Text className="text-gray-500 font-body">Map Background</Text>
      </View>

      <SafeAreaView className="flex-1 px-6">
        {/* Top Header */}
        <View className="flex-row items-center justify-between mt-4">
          <TouchableOpacity
            onPress={() => navigation.openDrawer()}
            className="h-12 w-12 bg-white rounded-full items-center justify-center shadow-sm"
          >
            <Ionicons name="menu" size={28} color="black" />
          </TouchableOpacity>
        </View>

        <View className="flex-1" />

        {/* Bottom Card */}
        <View className="bg-white rounded-3xl p-6 mb-4 shadow-lg">
          <Text className="text-xl font-heading-bold text-black mb-6">
            {isRider ? "Available Orders" : "Courier Delivery"}
          </Text>

          {!isRider ? (
            <View>
              {/* Pickup/Dropoff dots and line */}
              <View className="flex-row">
                <View className="items-center mr-4">
                  <View className="h-4 w-4 rounded-full bg-blue-700 border-4 border-blue-200" />
                  <View className="w-[1px] h-10 border-l border-dashed border-gray-400 my-1" />
                  <View className="h-4 w-4 rounded-full bg-oliveGreen border-4 border-green-100" />
                </View>

                <View className="flex-1">
                  <View className="mb-4">
                    <TextInput
                      placeholder="Pick Up location"
                      className="border-b border-gray-100 py-1 font-body text-gray-400"
                    />
                    <TouchableOpacity className="absolute right-0 top-1 overflow-hidden flex-row items-center">
                      <Ionicons name="location" size={14} color="blue" />
                      <Text className="text-blue-700 text-xs font-body-bold ml-1">
                        Current location
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View>
                    <TextInput
                      placeholder="Drop Off"
                      className="border-b border-gray-100 py-1 font-body text-gray-400"
                    />
                  </View>
                </View>
              </View>

              <View className="flex-row items-center mt-6 mb-6">
                <Ionicons
                  name="call"
                  size={20}
                  color="black"
                  className="mr-4"
                />
                <TextInput
                  placeholder="Recipient Phone Number"
                  placeholderTextColor="#9CA3AF"
                  className="flex-1 border-b border-gray-100 py-1 font-body text-gray-400"
                />
              </View>

              <Button title="Continue" className="h-14" onPress={() => {}} />
            </View>
          ) : (
            <View className="items-center justify-center py-10">
              <MaterialIcons name="directions-bike" size={60} color="#D80606" />
              <Text className="text-gray-500 font-body mt-4">
                Looking for nearby orders...
              </Text>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}
