import { updateProfileImage } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useAuthStore } from "@/store/auth-store";
import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useNavigation } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SettingsScreen = () => {
  const queryClient = useQueryClient();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { user, setUser, clearAuth } = useAuthStore();
  const [uploading, setUploading] = useState(false);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await clearAuth();
        },
      },
    ]);
  };

  const handleUpdateImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        setUploading(true);
        const imageUri = result.assets[0].uri;
        const fileName = imageUri.split("/").pop() || "profile.jpg";
        const match = /\.(\w+)$/.exec(fileName);
        const type = match ? `image/${match[1]}` : `image/jpeg`;

        const formData = new FormData();
        formData.append("file", {
          uri: imageUri,
          name: fileName,
          type,
        } as any);

        const res = await updateProfileImage(formData);

        if (user) {
          // Merge old user state perfectly with new data without dropping state fields
          setUser({ ...user, ...res.data } as any);
        }

        queryClient.invalidateQueries({ queryKey: ["current-user"] });

        Alert.alert("Success", "Profile image updated successfully");
      }
    } catch (err: any) {
      Alert.alert("Error", getErrorMessage(err));
    } finally {
      setUploading(false);
    }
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
          <TouchableOpacity
            onPress={handleUpdateImage}
            disabled={uploading}
            className="w-24 h-24 rounded-full bg-gray-300 items-center justify-center overflow-hidden mb-4 relative"
          >
            {user?.image?.url ? (
              <Image
                source={user.image.url}
                className="w-full h-full"
                contentFit="cover"
                style={{ width: 100, height: 100 }}
              />
            ) : (
              <Ionicons name="person" size={60} color="#9CA3AF" />
            )}
            {uploading && (
              <View className="absolute inset-0 bg-black/30 items-center justify-center">
                <ActivityIndicator size="small" color="#ffffff" />
              </View>
            )}
            {!uploading && (
              <View className="absolute bottom-0 w-full bg-black/40 py-0.5 items-center justify-center">
                <Text className="text-white text-[10px] font-body-bold">
                  EDIT
                </Text>
              </View>
            )}
          </TouchableOpacity>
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
