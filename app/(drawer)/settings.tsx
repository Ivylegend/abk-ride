import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useNavigation } from "expo-router";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SettingsScreen = () => {
  const navigation = useNavigation<DrawerNavigationProp<any>>();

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
        <Text className="flex-1 text-center text-xl font-heading-bold text-black mr-8">
          Settings
        </Text>
      </View>

      <View className="flex-1 items-center justify-center p-6">
        <Ionicons name="settings-outline" size={80} color="#D80606" />
        <Text className="text-xl font-heading-bold text-black mt-4">
          Settings Screen
        </Text>
        <Text className="text-sm font-body text-gray-400 mt-2 text-center">
          Manage your account, notifications, and app preferences here.
        </Text>
      </View>
    </SafeAreaView>
  );
};

export default SettingsScreen;
