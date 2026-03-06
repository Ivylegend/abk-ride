import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";

export default function PersonalCameraScreen() {
  const router = useRouter();
  const { data, updateData } = useRiderOnboarding();

  const takePicture = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Denied",
          "We need camera permissions to take a picture.",
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.8,
      });

      if (!result.canceled) {
        updateData({ personalPicture: result.assets[0].uri });
        router.back();
      }
    } catch (error) {
      Alert.alert("Error", "Failed to take picture");
    }
  };

  return (
    <Container contentContainerClassName="py-4 items-center">
      <View className="w-full flex-row">
        <TouchableOpacity onPress={() => router.back()} className="mb-6">
          <Ionicons name="chevron-back" size={24} color="black" />
        </TouchableOpacity>
      </View>

      <Text
        className="mt-4 mb-2 text-xl font-heading-bold text-gray-900 text-center"
        style={{ fontFamily: "NunitoSans_700Bold", fontSize: 20 }}
      >
        Personal Picture
      </Text>

      <Text className="text-gray-500 text-center mb-10 px-6 font-body">
        Take a clear picture in good light, no filters, sunglasses, or masks
      </Text>

      <View className="w-full aspect-[4/5] bg-gray-100 rounded-[32px] overflow-hidden mb-12">
        {data.personalPicture ? (
          <Image
            source={data.personalPicture}
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <Image
            source="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop"
            style={{ width: "100%", height: "100%", opacity: 0.5 }}
          />
        )}
      </View>

      <View className="w-full">
        <Button
          title="Take Picture"
          onPress={takePicture}
          textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
        />
      </View>
    </Container>
  );
}
