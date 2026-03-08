import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { updateProfile, updateProfileImage } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useAuthStore } from "@/store/auth-store";
import { Ionicons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const PersonalInfoScreen = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [firstName, setFirstName] = useState(user?.first_name || "");
  const [lastName, setLastName] = useState(user?.last_name || "");
  const [phone, setPhone] = useState(user?.phone_number || "");
  const [email, setEmail] = useState(user?.email || "");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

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

        await updateProfileImage(formData);
        queryClient.invalidateQueries({ queryKey: ["current-user"] });
        Alert.alert("Success", "Profile image updated successfully");
      }
    } catch (err: any) {
      Alert.alert("Error", getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      await updateProfile({
        first_name: firstName,
        last_name: lastName,
        phone_number: phone,
      });
      queryClient.invalidateQueries({ queryKey: ["current-user"] });
      Alert.alert("Success", "Profile updated successfully");
      router.back();
    } catch (err: any) {
      Alert.alert("Error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        {/* Header */}
        <View className="flex-row items-center px-6 py-4">
          <TouchableOpacity onPress={() => router.back()} className="p-1">
            <Ionicons name="chevron-back" size={28} color="black" />
          </TouchableOpacity>
          <Text className="flex-1 text-center text-xl font-heading-bold text-black mr-8">
            Personal Info
          </Text>
        </View>

        <ScrollView
          className="flex-1 px-6"
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Image Section */}
          <View className="items-center mt-8 mb-10">
            <TouchableOpacity
              onPress={handleUpdateImage}
              disabled={uploading}
              className="w-32 h-32 rounded-full bg-gray-100 items-center justify-center relative border border-gray-50 shadow-sm"
            >
              {user?.image?.url ? (
                <Image
                  source={user.image.url}
                  className="w-full h-full rounded-full"
                  contentFit="cover"
                  style={{ width: 128, height: 128, borderRadius: "50%" }}
                />
              ) : (
                <Ionicons name="person" size={80} color="#D1D5DB" />
              )}

              {uploading ? (
                <View className="absolute inset-0 bg-black/30 items-center justify-center">
                  <ActivityIndicator size="small" color="#ffffff" />
                </View>
              ) : (
                <View
                  style={{ bottom: -10, right: -2, elevation: 5, zIndex: 10 }}
                  className="absolute bg-red-600 rounded-full h-8 w-8 items-center justify-center border-2 border-white"
                >
                  <Ionicons name="add" size={20} color="white" />
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <View className="gap-y-1">
            <View>
              <Input
                label="First Name"
                placeholder="Enter First Name"
                value={firstName}
                onChangeText={setFirstName}
              />
            </View>

            <View>
              <Input
                label="Last Name"
                placeholder="Enter Last Name"
                value={lastName}
                onChangeText={setLastName}
              />
            </View>

            <View>
              <Input
                label="Phone Number"
                placeholder="Enter Phone Number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>

            <View>
              <Input
                label="Email"
                placeholder="Enter your email"
                value={email}
                onChangeText={setEmail}
                disabled
              />
            </View>

            <Button
              title="Save"
              onPress={handleSave}
              isLoading={loading}
              className="bg-red-600 h-14 rounded-2xl"
              textStyle={{
                fontFamily: "NunitoSans_700Bold",
                color: "white",
                fontSize: 16,
              }}
            />
          </View>
          <View className="h-10" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default PersonalInfoScreen;
