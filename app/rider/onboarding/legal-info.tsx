import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";

export default function LegalInfoScreen() {
  const router = useRouter();
  const { data, updateData } = useRiderOnboarding();

  const handleUploadNin = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled) {
        updateData({ ninPicture: result.assets[0].uri });
      }
    } catch (error) {
      Alert.alert("Error", "Failed to upload image",);
    }
  };

  const handleContinue = () => {
    router.push("/rider/onboarding/vehicle-info");
  };

  return (
    <Container contentContainerClassName="py-4">
      <TouchableOpacity onPress={() => router.back()} className="mb-6">
        <Ionicons name="chevron-back" size={24} color="black" />
      </TouchableOpacity>

      <Text
        className="mb-8 text-xl font-heading-bold text-gray-900"
        style={{ fontFamily: "NunitoSans_700Bold", fontSize: 20 }}
      >
        Legal Information
      </Text>

      <View className="mb-8 font-body">
        <TouchableOpacity
          onPress={handleUploadNin}
          className="w-24 h-24 bg-gray-100 rounded-2xl items-center justify-center overflow-hidden mb-2"
        >
          {data.ninPicture ? (
            <Image
              source={data.ninPicture}
              style={{ width: "100%", height: "100%" }}
            />
          ) : (
            <Ionicons name="add" size={32} color="black" />
          )}
        </TouchableOpacity>
        <Text className="text-gray-500 text-xs text-black">Upload Nin</Text>
      </View>

      <View>
        <Input
          label="Nin Number"
          placeholder="Enter your Nin Number"
          value={data.ninNumber}
          onChangeText={(val) => updateData({ ninNumber: val })}
          keyboardType="numeric"
        />
      </View>

      <View className="mt-8">
        <Button
          title="Continue"
          onPress={handleContinue}
          textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
        />
      </View>
    </Container>
  );
}
