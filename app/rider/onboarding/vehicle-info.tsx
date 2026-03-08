import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import { updateRiderProfile } from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function VehicleInfoScreen() {
  const router = useRouter();
  const { data, updateData } = useRiderOnboarding();
  const [isLoading, setIsLoading] = useState(false);

  const isFormValid =
    !!data.vehiclePicture &&
    !!data.licensePlate &&
    !!data.vehicleColor &&
    !!data.vehicleBrand &&
    !!data.vehicleModel;

  const handleSubmit = async () => {
    if (!isFormValid) {
      Alert.alert(
        "Error",
        "Please upload a vehicle picture and fill all fields",
      );
      return;
    }

    try {
      setIsLoading(true);

      // Step 1: Update vehicle details
      await updateRiderProfile({
        plate_number: data.licensePlate,
        vehicle_color: data.vehicleColor,
        vehicle_brand: data.vehicleBrand,
        vehicle_model: data.vehicleModel,
      });

      router.push("/rider/onboarding/reviewing");
    } catch (error) {
      Alert.alert("Error", getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container contentContainerClassName="py-0">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="py-4">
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
              className={`w-24 h-24 bg-gray-100 rounded-2xl items-center justify-center overflow-hidden mb-2 border-2 ${!data.vehiclePicture ? "border-dashed border-gray-300" : "border-transparent"}`}
            >
              {data.vehiclePicture ? (
                <Image
                  source={data.vehiclePicture}
                  style={{ width: "100%", height: "100%" }}
                />
              ) : (
                <Ionicons name="camera" size={32} color="#9CA3AF" />
              )}
            </TouchableOpacity>
            <Text className="text-gray-500 text-xs font-body">
              Vehicle Picture <Text className="text-primary">*</Text>
            </Text>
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

          <View className="mt-8 mb-4">
            <Button
              title="Submit"
              onPress={handleSubmit}
              isLoading={isLoading}
              disabled={!isFormValid || isLoading}
              className={isFormValid ? "bg-primary" : "bg-gray-200"}
              textStyle={{
                fontSize: 16,
                fontFamily: "NunitoSans_700Bold",
                color: isFormValid ? "white" : "#9CA3AF",
              }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Container>
  );
}
