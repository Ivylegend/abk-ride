import Button from "@/components/ui/button";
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
  ScrollView,
  Text,
  TextInput,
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
        email: email,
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
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <Ionicons name="chevron-back" size={28} color="black" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-xl font-heading-bold text-black mr-8">
          Personal Info
        </Text>
      </View>

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        {/* Profile Image Section */}
        <View className="items-center mt-8 mb-10">
          <TouchableOpacity
            onPress={handleUpdateImage}
            disabled={uploading}
            className="w-32 h-32 rounded-full bg-gray-100 items-center justify-center overflow-hidden relative border border-gray-50 shadow-sm"
          >
            {user?.image?.url ? (
              <Image
                source={user.image.url}
                className="w-full h-full"
                contentFit="cover"
              />
            ) : (
              <Ionicons name="person" size={80} color="#D1D5DB" />
            )}

            {uploading ? (
              <View className="absolute inset-0 bg-black/30 items-center justify-center">
                <ActivityIndicator size="small" color="#ffffff" />
              </View>
            ) : (
              <View className="absolute bottom-2 right-2 bg-red-600 rounded-full h-8 w-8 items-center justify-center border-2 border-white">
                <Ionicons name="add" size={20} color="white" />
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Form Fields */}
        <View className="gap-y-6">
          <View>
            <Text className="text-gray-500 font-body-bold mb-2 ml-1">
              First Name
            </Text>
            <View className="h-14 border border-gray-200 rounded-2xl bg-white px-4 justify-center">
              <TextInput
                value={firstName}
                onChangeText={setFirstName}
                placeholder="Enter First Name"
                className="text-lg font-body text-black"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          <View>
            <Text className="text-gray-500 font-body-bold mb-2 ml-1">
              Last Name
            </Text>
            <View className="h-14 border border-gray-200 rounded-2xl bg-white px-4 justify-center">
              <TextInput
                value={lastName}
                onChangeText={setLastName}
                placeholder="Enter Last Name"
                className="text-lg font-body text-black"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          <View>
            <Text className="text-gray-500 font-body-bold mb-2 ml-1">
              Phone Number
            </Text>
            <View className="h-14 border border-gray-200 rounded-2xl bg-white px-4 justify-center">
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="Enter Phone Number"
                className="text-lg font-body text-black"
                keyboardType="phone-pad"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          <View className="mb-8">
            <Text className="text-gray-500 font-body-bold mb-2 ml-1">
              Email Address
            </Text>
            <View className="h-14 border border-gray-200 rounded-2xl bg-white px-4 justify-center">
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Enter Email Address"
                className="text-lg font-body text-black"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          <Button
            title="Save"
            onPress={handleSave}
            isLoading={loading}
            className="bg-red-600 h-16 rounded-2xl"
            textStyle={{ fontFamily: "NunitoSans_700Bold", color: "white" }}
          />
        </View>
        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
};

export default PersonalInfoScreen;
