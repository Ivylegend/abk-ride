import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

export default function RegisterScreen() {
  const router = useRouter();

  return (
    <Container contentContainerClassName="py-4">
      <TouchableOpacity onPress={() => router.back()} className="mb-6">
        <Ionicons name="chevron-back" size={24} color="black" />
      </TouchableOpacity>

      <Text
        className="mb-8 text-xl font-heading-bold text-gray-900"
        style={{ fontFamily: "NunitoSans_700Bold", fontSize: 20 }}
      >
        Create Account
      </Text>

      <View>
        <Input label="First Name" placeholder="Enter your first name" />
        <Input label="Last Name" placeholder="Enter your last name" />
        <Input label="Phone Number" placeholder="Enter your phone number" />
        <Input
          label="Email Address"
          placeholder="Enter your email address"
          keyboardType="email-address"
        />
      </View>

      <View className="mt-8">
        <Button
          title="Continue"
          onPress={() =>
            router.push({
              pathname: "/(auth)/verify",
              params: { flow: "register" },
            })
          }
          textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
        />
      </View>

      <View className="flex-row items-center justify-center mt-6">
        <Text
          className="text-gray-500"
          style={{ fontFamily: "Manrope_400Regular", fontSize: 14 }}
        >
          Already have an account?{" "}
        </Text>
        <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
          <Text
            className="text-primary"
            style={{ fontFamily: "Manrope_700Bold", fontSize: 14 }}
          >
            Login
          </Text>
        </TouchableOpacity>
      </View>
    </Container>
  );
}
