import { getMyOrders, OrderRead } from "@/lib/actions/orders.actions";
import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useQuery } from "@tanstack/react-query";
import { useNavigation, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RideHistoryScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const [activeTab, setActiveTab] = useState<"ongoing" | "completed">(
    "ongoing",
  );
  const [selectedMonth, setSelectedMonth] = useState<number | "all">(
    new Date().getMonth(),
  );
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);

  const months = [
    { label: "All Time", value: "all" },
    { label: "January", value: 0 },
    { label: "February", value: 1 },
    { label: "March", value: 2 },
    { label: "April", value: 3 },
    { label: "May", value: 4 },
    { label: "June", value: 5 },
    { label: "July", value: 6 },
    { label: "August", value: 7 },
    { label: "September", value: 8 },
    { label: "October", value: 9 },
    { label: "November", value: 10 },
    { label: "December", value: 11 },
  ];

  const selectedMonthLabel =
    months.find((m) => m.value === selectedMonth)?.label || "Month";

  const {
    data: orders = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["orders"],
    queryFn: () => getMyOrders(),
  });

  const getStatusLabel = (status: string): "ongoing" | "completed" => {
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

  const filteredData = orders.filter((order) => {
    const statusMatch = getStatusLabel(order.status) === activeTab;
    if (!statusMatch) return false;

    if (selectedMonth === "all") return true;

    const orderDate = new Date(order.created_at);
    return orderDate.getMonth() === selectedMonth;
  });

  const renderItem = ({ item }: { item: OrderRead }) => (
    <TouchableOpacity
      className="flex-row items-center px-6 py-5 border-b border-gray-50"
      onPress={() => router.push(`/history/${item.id}`)}
    >
      <View className="mr-4">
        <Ionicons name="bicycle-outline" size={24} color="black" />
      </View>
      <View className="flex-1 mr-6">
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
              className="text-[10px] text-[#5D8200] font-body-bold"
              style={{ fontFamily: "NunitoSans_600SemiBold", fontSize: 12 }}
            >
              {item.status.charAt(0).toUpperCase() +
                item.status.slice(1).replace(/_/g, " ")}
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
              color={item.status === "cancelled" ? "#D80606" : "#5D8200"}
            />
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

        <TouchableOpacity
          onPress={() => setShowMonthDropdown(true)}
          className="ml-auto flex-row items-center bg-gray-50 px-4 py-2 rounded-xl"
        >
          <Text className="text-sm font-body text-gray-500 mr-1">
            {selectedMonthLabel}
          </Text>
          <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <Modal
        visible={showMonthDropdown}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowMonthDropdown(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowMonthDropdown(false)}>
          <View className="flex-1 bg-black/5 justify-end">
            <TouchableWithoutFeedback>
              <View className="bg-white rounded-t-[32px] p-6 pb-12 shadow-2xl">
                <View className="flex-row items-center justify-between mb-6">
                  <Text className="text-lg font-heading-bold text-black">
                    Filter by Month
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowMonthDropdown(false)}
                    className="p-1"
                  >
                    <Ionicons name="close" size={24} color="black" />
                  </TouchableOpacity>
                </View>
                <FlatList
                  data={months}
                  keyExtractor={(item) => item.label}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedMonth(item.value as any);
                        setShowMonthDropdown(false);
                      }}
                      className={`py-4 border-b border-gray-50 flex-row items-center justify-between`}
                    >
                      <Text
                        className={`text-base ${
                          selectedMonth === item.value
                            ? "font-body-bold text-black"
                            : "font-body text-gray-500"
                        }`}
                      >
                        {item.label}
                      </Text>
                      {selectedMonth === item.value && (
                        <Ionicons name="checkmark" size={20} color="#5D8200" />
                      )}
                    </TouchableOpacity>
                  )}
                  scrollEnabled={false}
                />
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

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
