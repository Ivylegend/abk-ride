import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OrderDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();

  // Mock checking if it's ongoing or completed based on ID
  const isOngoing = id === "1" || id === "2";

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <Ionicons name="chevron-back" size={28} color="black" />
        </TouchableOpacity>
        <View className="flex-1 items-center">
          <Text className="text-xl font-heading-bold text-black">
            Deliver with Ayodele
          </Text>
          <Text className="text-xs font-body text-gray-500">
            Fri, 20 Feb 2026
          </Text>
        </View>
        <View className="h-10 w-10 rounded-full overflow-hidden bg-gray-100">
          <Image
            source="https://images.unsplash.com/photo-1542909168-82c3e7fdca5c?q=80&w=200&auto=format&fit=crop"
            style={{ width: "100%", height: "100%" }}
          />
        </View>
      </View>

      <ScrollView className="flex-1">
        {/* Mock Map */}
        <View className="mx-6 h-48 bg-gray-100 rounded-3xl overflow-hidden mt-4">
          <Image
            source="https://maps.googleapis.com/maps/api/staticmap?center=6.5244,3.3792&zoom=14&size=600x400&key=YOUR_API_KEY"
            style={{ width: "100%", height: "100%" }}
          />
        </View>

        {/* Locations */}
        <View className="px-6 mt-8">
          <View className="flex-row">
            <View className="items-center mr-4 pt-1">
              <View className="h-4 w-4 rounded-full bg-blue-700 border-2 border-white shadow-sm" />
              <View className="w-[1px] h-10 border-l border-dashed border-gray-400 my-1" />
              <View className="h-4 w-4 rounded-full bg-oliveGreen border-2 border-white shadow-sm" />
            </View>
            <View className="flex-1">
              <View className="flex-row justify-between mb-8">
                <Text className="text-lg font-body-semibold text-black">
                  Abeokuta St 8
                </Text>
                <Text className="text-sm font-body text-gray-400">11:19</Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="text-lg font-body-semibold text-black">
                  University Of Lagos, Akoka
                </Text>
                <View className="items-end">
                  <Text className="text-sm font-body text-gray-400">12:05</Text>
                  {isOngoing && (
                    <View className="bg-[#FFFCE4] px-2 py-0.5 rounded-full mt-1">
                      <Text className="text-[10px] text-[#F9BF03] font-body-bold">
                        Ongoing
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>
        </View>

        <View className="h-[1px] bg-gray-50 mt-10 mx-6" />

        {/* Payment */}
        <View className="px-6 mt-6">
          <Text className="text-xl font-heading-bold text-black mb-4">
            Payment
          </Text>
          <View className="flex-row justify-between mb-4">
            <Text className="text-sm font-body text-gray-500">
              Delivery Free
            </Text>
            <Text className="text-sm font-body-semibold text-black">
              N5,890.72
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-lg font-heading-bold text-black">Total</Text>
            <Text className="text-lg font-heading-bold text-black">
              N5,890.72
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View className="px-6 mt-12 mb-8">
          {isOngoing ? (
            <>
              <TouchableOpacity className="h-16 bg-gray-50 rounded-2xl items-center justify-center mb-4">
                <Text className="text-black font-heading-bold text-lg">
                  Call Rider
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push("/history/track")}
                className="h-16 bg-gray-50 rounded-2xl items-center justify-center"
              >
                <Text className="text-black font-heading-bold text-lg">
                  Track Order
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity className="h-16 bg-gray-50 rounded-2xl items-center justify-center mb-4">
                <Text className="text-black font-heading-bold text-lg">
                  Rebook
                </Text>
              </TouchableOpacity>
              <TouchableOpacity className="h-16 bg-gray-50 rounded-2xl items-center justify-center">
                <Text className="text-black font-heading-bold text-lg">
                  Give a Review
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
