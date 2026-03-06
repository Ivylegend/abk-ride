import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import { useUserType } from "@/store/use-user-type";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Text, View } from "react-native";

export default function SuccessScreen() {
  const router = useRouter();
  const { toggleUserType } = useUserType();

  const handleStartRiding = () => {
    // 1. In a real app, we would update the user's role in the DB/Store
    // 2. Switch the active UI mode to 'rider'
    toggleUserType();
    // 3. Return to the main screen
    router.replace("/(drawer)");
  };

  return (
    <Container contentContainerClassName="flex-1 items-center justify-center bg-white px-8">
      <View className="mb-10 items-center justify-center">
        <View className="w-48 h-48 rounded-full bg-[#838B161A] items-center justify-center">
          <View className="w-36 h-36 rounded-full bg-[#838B16] items-center justify-center">
            <Ionicons name="checkmark" size={80} color="white" />
          </View>
        </View>
      </View>

      <Text
        className="text-2xl font-heading-bold text-gray-900 mb-2 text-center"
        style={{ fontFamily: "NunitoSans_700Bold" }}
      >
        Congratulations
      </Text>

      <Text className="text-gray-500 text-center font-body text-base mb-12">
        Your Rider verification is{"\n"}successful
      </Text>

      <View className="w-full">
        <Button
          title="Start Riding"
          onPress={handleStartRiding}
          textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
        />
      </View>
    </Container>
  );
}
