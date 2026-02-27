import { useAuthStore } from "@/store/auth-store";
import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useNavigation } from "expo-router";
import React from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SettingsScreen = () => {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { user, clearAuth } = useAuthStore();

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await clearAuth();
          // The global _layout redirect handles navigating back to splash for us!
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity
          onPress={() => navigation.openDrawer()}
          className="p-1"
        >
          <Ionicons name="menu" size={28} color="black" />
        </TouchableOpacity>
        <Text
          className="flex-1 text-center text-xl font-heading-bold text-black mr-8"
          style={{ fontFamily: "NunitoSans_700Bold" }}
        >
          Settings
        </Text>
      </View>

      <View className="flex-1 px-6">
        <View className="items-center mt-12 mb-12">
          <View className="w-24 h-24 rounded-full bg-gray-300 items-center justify-center overflow-hidden mb-4">
            <Ionicons name="person" size={60} color="#9CA3AF" />
          </View>
          <Text
            className="text-xl font-heading-bold text-black"
            style={{ fontFamily: "NunitoSans_700Bold" }}
          >
            {user?.first_name} {user?.last_name}
          </Text>
          <View className="flex-row items-center mt-2">
            {[1, 2, 3, 4].map((i) => (
              <Ionicons
                key={i}
                name="star"
                size={16}
                color="#838B16"
                className="mr-1"
              />
            ))}
            <Ionicons
              name="star-half"
              size={16}
              color="#838B16"
              className="mr-2"
            />
            <Text
              className="text-sm font-body-bold text-gray-700"
              style={{ fontFamily: "Manrope_600SemiBold" }}
            >
              (4.5)
            </Text>
          </View>
        </View>

        <TouchableOpacity className="py-6 border-b border-white">
          <Text
            className="text-lg font-body text-black"
            style={{ fontFamily: "NunitoSans_600SemiBold" }}
          >
            Personal Info
          </Text>
        </TouchableOpacity>

        <TouchableOpacity className="py-6 border-b border-white">
          <Text
            className="text-lg font-body text-black"
            style={{ fontFamily: "NunitoSans_600SemiBold" }}
          >
            Login & Security
          </Text>
        </TouchableOpacity>

        {/* Space */}
        <View className="flex-1" />

        <TouchableOpacity
          className="mb-8 p-4 rounded-xl border border-red-500 items-center"
          onPress={handleLogout}
        >
          <Text
            className="text-red-500 font-body-bold text-lg"
            style={{ fontFamily: "NunitoSans_700Bold" }}
          >
            Log out
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default SettingsScreen;
