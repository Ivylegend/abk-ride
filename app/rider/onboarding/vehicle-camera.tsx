import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import { updateVehicleImage } from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Platform, Text, TouchableOpacity, View } from "react-native";

export default function VehicleCameraScreen() {
  const router = useRouter();
  const { data, updateData } = useRiderOnboarding();
  const [isLoading, setIsLoading] = useState(false);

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
        aspect: [4, 3], // Usually landscape for vehicle
        quality: 0.8,
      });

      if (!result.canceled) {
        setIsLoading(true);
        const uri = result.assets[0].uri;

        const filename = uri.split("/").pop() || "vehicle.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";

        const fileData = {
          uri: Platform.OS === "ios" ? uri.replace("file://", "") : uri,
          name: filename,
          type,
        };

        const formData = new FormData();
        formData.append("file", fileData as any);

        await updateVehicleImage(formData as any);
        updateData({ vehiclePicture: uri });
        router.back();
      }
    } catch (error) {
      console.log(error);
      Alert.alert("Error", getErrorMessage(error) || "Failed to take picture");
    } finally {
      setIsLoading(false);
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
        Vehicle Picture
      </Text>

      <Text className="text-gray-500 text-center mb-10 px-6 font-body">
        Take a clear picture in good light, make sure the license plate and body
        is visible
      </Text>

      <View className="w-full aspect-[4/3] bg-gray-100 rounded-[32px] overflow-hidden mb-12">
        {data.vehiclePicture ? (
          <Image
            source={data.vehiclePicture}
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <Image
            source="https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=600&auto=format&fit=crop"
            style={{ width: "100%", height: "100%", opacity: 0.5 }}
          />
        )}
      </View>

      <View className="w-full">
        <Button
          title="Take Picture"
          onPress={takePicture}
          isLoading={isLoading}
          disabled={isLoading}
          textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
        />
      </View>
    </Container>
  );
}
