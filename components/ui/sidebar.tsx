import { getMyRiderProfile } from "@/lib/actions/riders.actions";
import { useAuthStore } from "@/store/auth-store";
import { useUserType } from "@/store/use-user-type";
import {
  FontAwesome5,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { DrawerContentComponentProps } from "@react-navigation/drawer";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import Button from "./button";

const Sidebar = (props: DrawerContentComponentProps) => {
  const { user } = useAuthStore();
  const { userType, toggleUserType } = useUserType();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  // For now, prioritize local toggle state for testing
  const isRider = userType === "rider";

  const menuItems = isRider
    ? [
        {
          icon: "package-variant-closed",
          label: "Orders",
          type: "material",
          route: "/",
        },
        {
          icon: "calendar-month-outline",
          label: "Order History",
          type: "material",
          route: "/history",
        },
        {
          icon: "chat-question-outline",
          label: "Report an Issue",
          type: "material",
          route: "/report",
        },
        {
          icon: "settings-outline",
          label: "Settings",
          type: "ionicon",
          route: "/settings",
        },
      ]
    : [
        {
          icon: "motorcycle",
          label: "Couriers",
          type: "font-awesome",
          route: "/",
        },
        {
          icon: "calendar-outline",
          label: "Ride History",
          type: "ionicon",
          route: "/history",
        },
        {
          icon: "chat-question-outline",
          label: "Report an Issue",
          type: "material",
          route: "/report",
        },
        {
          icon: "settings-outline",
          label: "Settings",
          type: "ionicon",
          route: "/settings",
        },
      ];

  const renderIcon = (item: any) => {
    const color = "#111";
    const size = 24;
    if (item.type === "material")
      return (
        <MaterialCommunityIcons name={item.icon} size={size} color={color} />
      );
    if (item.type === "ionicon")
      return <Ionicons name={item.icon} size={size} color={color} />;
    if (item.type === "font-awesome")
      return <FontAwesome5 name={item.icon} size={20} color={color} />;
    return null;
  };

  return (
    <View className="flex-1 bg-white pt-14">
      {/* Profile Section */}
      <TouchableOpacity className="px-6 py-4 flex-row items-center">
        <View className="h-16 w-16 rounded-full bg-gray-200 items-center justify-center overflow-hidden mr-4">
          {user?.image?.url ? (
            <Image
              source={user.image.url}
              className="w-full h-full"
              contentFit="cover"
              style={{ width: 64, height: 64 }}
            />
          ) : (
            <Ionicons name="person" size={40} color="#9CA3AF" />
          )}
        </View>
        <View className="flex-1">
          <Text
            className="text-xl font-heading-bold text-black"
            style={{ fontFamily: "NunitoSans_700Bold" }}
          >
            {user?.first_name || "User"}
          </Text>
          <Text
            className="text-sm font-body text-gray-500"
            style={{ fontFamily: "NunitoSans_400Medium" }}
          >
            {isRider ? "Rider account" : "My account"}
          </Text>
          <View className="flex-row items-center mt-1">
            {[1, 2, 3, 4].map((i) => (
              <Ionicons
                key={i}
                name="star"
                size={14}
                color="#838B16"
                className="mr-0.5"
              />
            ))}
            <Ionicons
              name="star-half"
              size={14}
              color="#838B16"
              className="mr-1"
            />
            <Text className="text-sm font-body-bold text-black ml-1">
              (4.5)
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={24} color="black" />
      </TouchableOpacity>

      <View className="h-[1px] bg-gray-100 mx-6 my-2" />

      {/* Menu Items */}
      <ScrollView className="flex-1 px-6 mt-4">
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            className="flex-row items-center py-4"
            onPress={() => router.push(item.route as any)}
          >
            <View className="w-10">{renderIcon(item)}</View>
            <Text
              className="text-base font-body text-black ml-2"
              style={{ fontFamily: "NunitoSans_400Regular", fontSize: 16 }}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Toggle Button */}
      <View className="p-6 mb-8">
        <Button
          title={
            isRider
              ? "Customer Mode"
              : user?.role === "rider"
                ? "Rider Mode"
                : "Become a Rider"
          }
          onPress={async () => {
            if (isRider) {
              toggleUserType();
              return;
            }

            try {
              setIsLoading(true);
              const profile = await getMyRiderProfile();

              // Check for mandatory fields
              const isComplete =
                profile.nin &&
                profile.settlement_bank &&
                profile.account_number &&
                profile.plate_number &&
                profile.vehicle_brand &&
                profile.vehicle_model &&
                profile.vehicle_color;

              if (!isComplete) {
                if (!profile.plate_number) {
                  router.push("/rider/onboarding/vehicle-info");
                } else {
                  // Fallback to initial step if unsure
                  router.push("/rider/onboarding/personal-info");
                }
              } else {
                toggleUserType();
              }
            } catch (error: any) {
              // If profile doesn't exist (404), go to onboarding
              if (error?.response?.status === 404 || error?.status === 404) {
                router.push("/rider/onboarding/personal-info");
              } else {
                console.error("Rider check failed:", error);
                // Even if API fails, we could allow toggle for testing,
                // but let's be strict as requested.
                // Alert.alert("Error", "Could not verify rider status.");

                // For better UX during development, if it's not a 404, maybe just let them in?
                // No, user specifically asked to check details.
                router.push("/rider/onboarding/personal-info");
              }
            } finally {
              setIsLoading(false);
            }
          }}
          isLoading={isLoading}
          textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
        />
      </View>
    </View>
  );
};

export default Sidebar;
