import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import { login } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useAuthStore } from "@/store/auth-store";
import { useUserType } from "@/store/use-user-type";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";

export default function LoginScreen() {
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/splash");
    }
  };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors: { [key: string]: string } = {};
    if (!email.trim()) newErrors.email = "Email is required";
    if (!password.trim()) newErrors.password = "Password is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;

    try {
      setIsLoading(true);
      const response = await login({
        email: email,
        password: password,
      });

      const { access, user } = response.data;

      // Set the user type based on their default role
      if (user.role === "rider") {
        useUserType.getState().setUserType("rider");
      } else {
        useUserType.getState().setUserType("customer");
      }

      await useAuthStore.getState().loginSuccess(access, user);

      // RootLayout will automatically redirect to the primary dashboard
      router.replace("/(drawer)");
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      Alert.alert("Login Failed", errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container contentContainerClassName="py-4">
      <TouchableOpacity onPress={handleBack} className="mb-6">
        <Ionicons name="chevron-back" size={24} color="black" />
      </TouchableOpacity>

      <Text
        className="mb-8 text-xl font-heading-bold text-gray-900"
        style={{ fontFamily: "NunitoSans_700Bold", fontSize: 20 }}
      >
        Welcome Back!
      </Text>

      <View>
        <Input
          label="Email"
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
        />
      </View>
      <View>
        <Input
          label="Password"
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          isPassword
        />
      </View>

      <View className="mt-8">
        <Button
          title="Continue"
          onPress={onSubmit}
          isLoading={isLoading}
          textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
        />
      </View>

      <View className="flex-row items-center justify-center mt-6">
        <Text
          className="text-gray-500"
          style={{ fontFamily: "Manrope_400Regular", fontSize: 14 }}
        >
          New here?{" "}
        </Text>
        <TouchableOpacity onPress={() => router.push("/(auth)/register")}>
          <Text
            className="text-primary"
            style={{ fontFamily: "Manrope_700Bold", fontSize: 14 }}
          >
            Create Account
          </Text>
        </TouchableOpacity>
      </View>
    </Container>
  );
}
