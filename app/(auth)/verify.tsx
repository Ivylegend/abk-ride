import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";

export default function VerifyScreen() {
  const router = useRouter();
  const [otp, setOtp] = React.useState(["", "", "", "", "", ""]);

  return (
    <Container contentContainerClassName="py-4">
      <TouchableOpacity onPress={() => router.back()} className="mb-6">
        <Ionicons name="chevron-back" size={24} color="black" />
      </TouchableOpacity>

      <Text
        className="mb-2 text-xl font-heading-bold text-gray-900"
        style={{ fontFamily: "NunitoSans_700Bold", fontSize: 20 }}
      >
        Verify your Phone Number
      </Text>
      <Text
        className="mb-8 text-base font-body text-gray-500"
        style={{ fontFamily: "NunitoSans_400Medium", fontSize: 14 }}
      >
        Enter the security code sent to{" "}
        <Text className="font-body-bold text-gray-900">+234 709494345</Text> to
        verify your account
      </Text>

      <View className="flex-row justify-between mb-6">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <View
            key={index}
            className="h-14 w-[14%] items-center justify-center rounded-xl border-[1px] border-gray-200 bg-white"
          >
            <TextInput
              className="text-center text-xl font-body-bold text-gray-900"
              keyboardType="number-pad"
              maxLength={1}
              value={otp[index]}
              onChangeText={(val) => {
                const newOtp = [...otp];
                newOtp[index] = val;
                setOtp(newOtp);
              }}
            />
          </View>
        ))}
      </View>

      <View className="flex-row items-center justify-start mb-8">
        <Text className="text-gray-500 font-body">
          Didn&apos;t get the code?{" "}
        </Text>
        <TouchableOpacity>
          <Text className="font-body-bold text-primary">Resend</Text>
        </TouchableOpacity>
      </View>

      <Button
        title="Continue"
        onPress={() => router.push("/(auth)/password")}
        textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
      />
    </Container>
  );
}
