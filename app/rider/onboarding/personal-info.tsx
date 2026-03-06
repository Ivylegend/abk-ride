import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import { createRiderProfile, VehicleType } from "@/lib/actions/riders.actions";
import { getErrorMessage } from "@/lib/client";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";

const vehicleTypes: { label: string; value: VehicleType }[] = [
  { label: "Motorcycle", value: "motorcycle" },
  { label: "Bicycle", value: "bicycle" },
];

export default function PersonalInfoScreen() {
  const router = useRouter();
  const { data, updateData } = useRiderOnboarding();
  const [isLoading, setIsLoading] = useState(false);

  const isFormValid =
    data.nin.trim() !== "" &&
    data.settlementBank.trim() !== "" &&
    data.accountNumber.trim() !== "";

  const handleSubmit = async () => {
    if (!isFormValid) {
      Alert.alert("Missing Fields", "Please fill in all required fields.");
      return;
    }

    try {
      setIsLoading(true);
      await createRiderProfile({
        vehicle_type: data.vehicleType,
        nin: data.nin,
        settlement_bank: data.settlementBank,
        account_number: data.accountNumber,
      });
      router.push("/rider/onboarding/vehicle-info");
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
        Become a Rider
      </Text>
      <Text className="mb-8 text-sm font-body text-gray-500">
        Fill in your details to create your rider profile
      </Text>

      {/* Vehicle Type Selector */}
      <View className="mb-6">
        <Text className="text-sm font-body-semibold text-gray-700 mb-3">
          Vehicle Type
        </Text>
        <View className="flex-row">
          {vehicleTypes.map((type) => (
            <TouchableOpacity
              key={type.value}
              onPress={() => updateData({ vehicleType: type.value })}
              className={`flex-1 h-14 rounded-xl items-center justify-center mr-3 border ${
                data.vehicleType === type.value
                  ? "bg-primary border-primary"
                  : "bg-gray-50 border-gray-200"
              }`}
            >
              <Text
                className={`font-heading-bold text-base ${
                  data.vehicleType === type.value
                    ? "text-white"
                    : "text-gray-600"
                }`}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* NIN */}
      <Input
        label="NIN Number"
        placeholder="Enter your NIN Number"
        value={data.nin}
        onChangeText={(val) => updateData({ nin: val })}
        keyboardType="numeric"
      />

      {/* Settlement Bank */}
      <Input
        label="Settlement Bank"
        placeholder="Enter your bank name"
        value={data.settlementBank}
        onChangeText={(val) => updateData({ settlementBank: val })}
      />

      {/* Account Number */}
      <Input
        label="Account Number"
        placeholder="Enter your account number"
        value={data.accountNumber}
        onChangeText={(val) => updateData({ accountNumber: val })}
        keyboardType="numeric"
      />

      <View className="mt-8">
        <Button
          title="Create Rider Profile"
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
    </Container>
  );
}
