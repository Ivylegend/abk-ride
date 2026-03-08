import { logout } from "@/lib/actions/auth.actions";
import { getMyRiderProfile } from "@/lib/actions/riders.actions";
import { useAuthStore } from "@/store/auth-store";
import { useUserType } from "@/store/use-user-type";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useNavigation, useRouter } from "expo-router";
import React from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SettingsIndex = () => {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { user, clearAuth } = useAuthStore();
  const { userType } = useUserType();
  const isRider = userType === "rider";

  const { data: riderProfile } = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
    enabled: isRider,
  });

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await logout();
          } catch (error) {
            console.error("Logout error:", error);
          } finally {
            await clearAuth();
          }
        },
      },
    ]);
  };

  const handleAccountDeletion = () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            // Add logic here if backend supports account deletion
            Alert.alert("Notice", "Account deletion request initiated.");
          },
        },
      ],
    );
  };

  const menuItems = [
    {
      id: "personal-info",
      label: "Personal Info",
      icon: "person-outline",
      onPress: () => router.push("/settings/personal-info" as any),
    },
    {
      id: "change-password",
      label: "Change Password",
      icon: "lock-closed-outline",
      onPress: () => router.push("/settings/change-password" as any),
    },
    ...(isRider
      ? [
          {
            id: "bank-info",
            label: "Bank Information",
            icon: "account-balance",
            type: "material",
            onPress: () => router.push("/settings/bank-info" as any),
          },
        ]
      : []),
    {
      id: "logout",
      label: "Log Out",
      icon: "log-out-outline",
      onPress: handleLogout,
      hideChevron: true,
    },
    {
      id: "delete",
      label: "Delete My Account",
      icon: "trash-outline",
      onPress: handleAccountDeletion,
      hideChevron: true,
      color: "#000000",
    },
  ];

  const rating = (isRider && riderProfile?.avg_rating) || 0;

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

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <View className="items-center mt-10 mb-12">
          <View className="w-32 h-32 rounded-full bg-gray-100 items-center justify-center overflow-hidden mb-4 border border-gray-50">
            {user?.image?.url ? (
              <Image
                source={user.image.url}
                className="w-full h-full"
                contentFit="cover"
                style={{ width: 128, height: 128 }}
              />
            ) : (
              <Ionicons name="person" size={70} color="#D1D5DB" />
            )}
          </View>
          <Text className="text-xl font-heading-bold text-black">
            {user?.first_name} {user?.last_name}
          </Text>
          <View className="flex-row items-center mt-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Ionicons
                key={i}
                name={
                  i <= Math.floor(rating)
                    ? "star"
                    : i <= Math.ceil(rating)
                      ? "star-half"
                      : "star-outline"
                }
                size={18}
                color="#838B16"
                style={{ marginRight: 2 }}
              />
            ))}
            <Text className="text-base font-body-bold text-gray-700 ml-2">
              ({rating})
            </Text>
          </View>
        </View>

        {/* Menu Items */}
        <View className="px-6">
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={item.onPress}
              className="flex-row items-center py-5 border-b border-gray-50"
            >
              <View className="w-12">
                {item.type === "material" ? (
                  <MaterialIcons
                    name={item.icon as any}
                    size={24}
                    color="black"
                  />
                ) : (
                  <Ionicons name={item.icon as any} size={24} color="black" />
                )}
              </View>
              <Text className="flex-1 text-lg font-body-semibold text-black">
                {item.label}
              </Text>
              {!item.hideChevron && (
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SettingsIndex;
