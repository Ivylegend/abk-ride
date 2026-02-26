import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useNavigation, useRouter } from "expo-router";
import React, { useState } from "react";
import { FlatList, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RideHistoryScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const [activeTab, setActiveTab] = useState<"ongoing" | "completed">(
    "ongoing",
  );

  const historyData = [
    {
      id: "1",
      address: "54 Lambo Joseph Street, Lagos",
      date: "23 Dec 2026",
      time: "7:23",
      price: "N12,000",
      status: "ongoing",
    },
    {
      id: "2",
      address: "54 Lambo Joseph Street, Lagos",
      date: "23 Dec 2026",
      time: "7:23",
      price: "N12,000",
      status: "ongoing",
    },
    {
      id: "3",
      address: "54 Lambo Joseph Street, Lagos",
      date: "23 Dec 2026",
      time: "7:23",
      price: "N12,000",
      status: "completed",
    },
    {
      id: "4",
      address: "54 Lambo Joseph Street, Lagos",
      date: "23 Dec 2026",
      time: "7:23",
      price: "N12,000",
      status: "completed",
    },
  ];

  const filteredData = historyData.filter((item) => item.status === activeTab);

  const renderItem = ({ item }: { item: (typeof historyData)[0] }) => (
    <TouchableOpacity
      className="flex-row items-center px-6 py-5 border-b border-gray-50"
      onPress={() => router.push(`/history/${item.id}`)}
    >
      <View className="mr-4">
        <Ionicons name="bicycle-outline" size={24} color="black" />
      </View>
      <View className="flex-1">
        <Text
          className="text-sm font-body-semibold text-black"
          numberOfLines={2}
          style={{ fontFamily: "NunitoSans_700Bold", fontSize: 14 }}
        >
          {item.address}
        </Text>
        <Text
          className="text-xs font-body text-[#00000080] mt-1"
          style={{ fontFamily: "NunitoSans_500Medium", fontSize: 12 }}
        >
          {item.date} • {item.time}
        </Text>
      </View>
      <View className="items-end">
        <Text
          className="text-sm font-heading-bold text-black"
          style={{ fontFamily: "NunitoSans_700Bold", fontSize: 16 }}
        >
          {item.price}
        </Text>
        {item.status === "ongoing" ? (
          <View className="bg-[#A7EB0733] px-2 py-0.5 rounded-full mt-1">
            <Text
              className="text-[10px] text-[#FFCC00] font-body-bold"
              style={{ fontFamily: "NunitoSans_600SemiBold", fontSize: 12 }}
            >
              Ongoing
            </Text>
          </View>
        ) : (
          <TouchableOpacity className="mt-1">
            <Ionicons name="refresh" size={18} color="#D80606" />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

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
          Ride History
        </Text>
      </View>

      {/* Tabs and Filter */}
      <View className="flex-row items-center px-6 mt-4 mb-2">
        <View className="flex-row bg-gray-50 p-1 rounded-xl">
          <TouchableOpacity
            onPress={() => setActiveTab("ongoing")}
            className={`px-6 py-2 rounded-lg ${
              activeTab === "ongoing" ? "bg-white shadow-sm" : ""
            }`}
          >
            <Text
              className={`text-sm ${
                activeTab === "ongoing"
                  ? "font-body-bold text-black"
                  : "text-gray-400"
              }`}
            >
              Ongoing
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab("completed")}
            className={`px-6 py-2 rounded-lg ${
              activeTab === "completed" ? "bg-white shadow-sm" : ""
            }`}
          >
            <Text
              className={`text-sm ${
                activeTab === "completed"
                  ? "font-body-bold text-black"
                  : "text-gray-400"
              }`}
            >
              Completed
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity className="ml-auto flex-row items-center bg-gray-50 px-4 py-2 rounded-xl">
          <Text className="text-sm font-body text-gray-500 mr-1">February</Text>
          <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredData}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </SafeAreaView>
  );
}
