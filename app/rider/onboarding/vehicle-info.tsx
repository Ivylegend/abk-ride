import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import {
  updateRiderProfile,
  updateVehicleImage,
} from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Platform, Text, TouchableOpacity, View } from "react-native";

export default function VehicleInfoScreen() {
  const router = useRouter();
  const { data, updateData } = useRiderOnboarding();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    try {
      setIsLoading(true);

      // Step 1: Update vehicle details
      await updateRiderProfile({
        plate_number: data.licensePlate || null,
        vehicle_color: data.vehicleColor,
        vehicle_brand: data.vehicleBrand,
        vehicle_model: data.vehicleModel,
      });

      // Step 2: Upload vehicle image if selected
      if (data.vehiclePicture) {
        const uri = data.vehiclePicture;
        const filename = uri.split("/").pop() || "vehicle.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";

        const formData = new FormData();
        formData.append("file", {
          uri: Platform.OS === "ios" ? uri.replace("file://", "") : uri,
          name: filename,
          type,
        } as any);

        await updateVehicleImage(formData as any);
      }

      router.push("/rider/onboarding/reviewing");
    } catch (error) {
      Alert.alert("Error", getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container contentContainerClassName="py-4">
      <TouchableOpacity onPress={() => router.back()} className="mb-6">
        <Ionicons name="chevron-back" size={24} color="black" />
      </TouchableOpacity>

      <Text
        className="mb-2 text-xl font-heading-bold text-gray-900"
        style={{ fontFamily: "NunitoSans_700Bold", fontSize: 20 }}
      >
        Vehicle Information
      </Text>
      <Text className="mb-8 text-sm font-body text-gray-500">
        Add your vehicle details to complete your profile
      </Text>

      <View className="mb-8">
        <TouchableOpacity
          onPress={() => router.push("/rider/onboarding/vehicle-camera")}
          className="w-24 h-24 bg-gray-100 rounded-2xl items-center justify-center overflow-hidden mb-2"
        >
          {data.vehiclePicture ? (
            <Image
              source={data.vehiclePicture}
              style={{ width: "100%", height: "100%" }}
            />
          ) : (
            <Ionicons name="add" size={32} color="black" />
          )}
        </TouchableOpacity>
        <Text className="text-gray-500 text-xs">Vehicle Picture</Text>
      </View>

      <View>
        <Input
          label="License Plate No"
          placeholder="Enter License Plate No"
          value={data.licensePlate}
          onChangeText={(val) => updateData({ licensePlate: val })}
        />
        <Input
          label="Vehicle Color"
          placeholder="Enter Vehicle Color"
          value={data.vehicleColor}
          onChangeText={(val) => updateData({ vehicleColor: val })}
        />
        <Input
          label="Vehicle Brand"
          placeholder="Enter Vehicle Brand"
          value={data.vehicleBrand}
          onChangeText={(val) => updateData({ vehicleBrand: val })}
        />
        <Input
          label="Vehicle Model"
          placeholder="Enter Vehicle Model"
          value={data.vehicleModel}
          onChangeText={(val) => updateData({ vehicleModel: val })}
        />
      </View>

      <View className="mt-8">
        <Button
          title="Submit"
          onPress={handleSubmit}
          isLoading={isLoading}
          disabled={isLoading}
          textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
        />
      </View>
    </Container>
  );
}
