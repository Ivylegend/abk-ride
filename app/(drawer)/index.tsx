import CourierDeliverySheet from "@/components/CourierDeliverySheet";
import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useNavigation } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  return (
    <View className="flex-1 bg-gray-100">
      {/* Mock Map Background */}
      <View
        style={StyleSheet.absoluteFill}
        className="bg-gray-300 items-center justify-center"
      >
        <Text className="text-gray-500 font-body">Map Background</Text>
      </View>

      <SafeAreaView className="flex-1 px-6" edges={["top"]}>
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
      </SafeAreaView>

      {/* Expandable Bottom Sheet */}
      <CourierDeliverySheet />
    </View>
  );
}
