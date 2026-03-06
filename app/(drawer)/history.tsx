import { getMyOrders, OrderRead } from "@/lib/actions/orders.actions";
import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useNavigation as useNativeNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const HistoryHeader = () => {
  const navigation = useNativeNavigation<DrawerNavigationProp<any>>();
  return (
    <View className="flex-row items-center px-6 py-4">
      <TouchableOpacity onPress={() => navigation.openDrawer()} className="p-1">
        <Ionicons name="menu" size={28} color="black" />
      </TouchableOpacity>
      <Text className="flex-1 text-center text-xl font-heading-bold text-black mr-8">
        Ride History
      </Text>
    </View>
  );
};

export default function RideHistoryScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"ongoing" | "completed">(
    "ongoing",
  );

  const {
    data: orders = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["orders"],
    queryFn: () => getMyOrders(),
  });

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "searching":
      case "rider_assigned":
      case "accepted":
      case "picked_up":
      case "in_transit":
        return "ongoing";
      case "delivered":
      case "cancelled":
        return "completed";
      default:
        return "ongoing";
    }
  };

  const filteredData = orders.filter(
    (order) => getStatusLabel(order.status) === activeTab,
  );

  const renderItem = ({ item }: { item: OrderRead }) => (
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
          {item.dropoff_address}
        </Text>
        <Text
          className="text-xs font-body text-[#00000080] mt-1"
          style={{ fontFamily: "NunitoSans_500Medium", fontSize: 12 }}
        >
          {new Date(item.created_at).toLocaleDateString()} •{" "}
          {new Date(item.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
      </View>
      <View className="items-end">
        <Text
          className="text-sm font-heading-bold text-black"
          style={{ fontFamily: "NunitoSans_700Bold", fontSize: 16 }}
        >
          {item.total_amount
            ? `N${Number(item.total_amount).toLocaleString()}`
            : item.delivery_fee
              ? `N${Number(item.delivery_fee).toLocaleString()}`
              : "N0"}
        </Text>
        {getStatusLabel(item.status) === "ongoing" ? (
          <View className="bg-[#A7EB0733] px-2 py-0.5 rounded-full mt-1">
            <Text
              className="text-[10px] text-[#A7EB07] font-body-bold"
              style={{ fontFamily: "NunitoSans_600SemiBold", fontSize: 12 }}
            >
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </Text>
          </View>
        ) : (
          <TouchableOpacity className="mt-1">
            <Ionicons
              name={
                item.status === "cancelled"
                  ? "close-circle"
                  : "checkmark-circle"
              }
              size={18}
              color={item.status === "cancelled" ? "#D80606" : "#A7EB07"}
            />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      <HistoryHeader />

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

        <TouchableOpacity onPress={() => setActiveTab("completed")} className="ml-auto flex-row items-center bg-gray-50 px-4 py-2 rounded-xl">
          <Text className="text-sm font-body text-gray-500 mr-1">February</Text>
          <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#D80606" />
        </View>
      ) : (
        <FlatList
          data={filteredData}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          onRefresh={refetch}
          refreshing={isLoading}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center mt-20">
              <Text className="text-gray-400 font-body">No orders found</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
