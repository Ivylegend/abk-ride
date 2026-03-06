import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import { useAuthStore } from "@/store/auth-store";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { Text, TouchableOpacity, View } from "react-native";

export default function PersonalInfoScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { data, updateData } = useRiderOnboarding();

  useEffect(() => {
    // Prefill if user exists
    if (user && !data.firstName) {
      updateData({
        firstName: user.first_name || "",
        lastName: user.last_name || "",
      });
    }
  }, [user]);

  const handleContinue = () => {
    router.push("/rider/onboarding/legal-info");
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
        Become a Rider
      </Text>

      <View className="mb-8 font-body">
        <TouchableOpacity
          onPress={() => router.push("/rider/onboarding/personal-camera")}
          className="w-24 h-24 bg-gray-100 rounded-2xl items-center justify-center overflow-hidden mb-2"
        >
          {data.personalPicture ? (
            <Image
              source={data.personalPicture}
              style={{ width: "100%", height: "100%" }}
            />
          ) : (
            <Ionicons name="add" size={32} color="black" />
          )}
        </TouchableOpacity>
        <Text className="text-gray-500 text-xs">Personal Picture</Text>
      </View>

      <View>
        <Input
          label="First Name"
          placeholder="Enter your First Name"
          value={data.firstName}
          onChangeText={(val) => updateData({ firstName: val })}
        />
        <Input
          label="Last Name"
          placeholder="Enter your Last Name"
          value={data.lastName}
          onChangeText={(val) => updateData({ lastName: val })}
        />
        <Input
          label="Date of Birth"
          placeholder="DD/MM/YYYY"
          value={data.dateOfBirth}
          onChangeText={(val) => updateData({ dateOfBirth: val })}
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
