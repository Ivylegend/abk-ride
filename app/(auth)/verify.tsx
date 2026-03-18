import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import { sendOtp, verifyOtp } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { Alert, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function VerifyScreen() {
  const router = useRouter();
  const { email, flow } = useLocalSearchParams<{
    email: string;
    flow: "register" | "login";
  }>();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    // Auto-focus previous input on backspace
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleContinue = async () => {
    const otpCode = otp.join("");
    if (otpCode.length < 6) {
      Alert.alert("Error", "Please enter the 6-digit code sent to your email.");
      return;
    }

    if (!email) {
      Alert.alert("Error", "Email is missing. Please try again.");
      return;
    }

    try {
      setIsLoading(true);
      await verifyOtp({ email, otp_code: otpCode });

      if (flow === "login") {
        router.replace("/(drawer)");
      } else {
        router.push("/(auth)/login");
      }
    } catch (error) {
      const message = getErrorMessage(error);
      Alert.alert("Verification Failed", message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      Alert.alert("Error", "Email is missing. Please try again.");
      return;
    }

    try {
      setIsResending(true);
      await sendOtp({ email });
      Alert.alert("Success", "A new code has been sent to your email.");
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch (error) {
      const message = getErrorMessage(error);
      Alert.alert("Error", message);
    } finally {
      setIsResending(false);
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
        Verify your Email Address
      </Text>
      <Text
        className="mb-8 text-base font-body text-gray-500"
        style={{ fontFamily: "NunitoSans_400Medium", fontSize: 14 }}
      >
        Enter the security code sent to{" "}
        <Text className="font-body-bold text-gray-900">
          {email || "your email"}
        </Text>{" "}
        to verify your account
      </Text>

      <View className="flex-row justify-between mb-6">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <View
            key={index}
            className="h-14 w-[14%] items-center justify-center rounded-xl border-[1px] border-gray-200 bg-white"
          >
            <TextInput
              ref={(ref) => {
                inputRefs.current[index] = ref;
              }}
              className="text-center text-xl font-body-bold text-gray-900"
              keyboardType="number-pad"
              maxLength={1}
              value={otp[index]}
              onChangeText={(val) => handleOtpChange(val, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
            />
          </View>
        ))}
      </View>

      <View className="flex-row items-center justify-start mb-8">
        <Text
          className="text-gray-500 font-body"
          style={{ fontFamily: "NunitoSans_400Medium" }}
        >
          Didn&apos;t get the code?{" "}
        </Text>
        <TouchableOpacity onPress={handleResend} disabled={isResending}>
          <Text
            className="font-body-bold text-primary"
            style={{
              fontFamily: "NunitoSans_700Bold",
              color: isResending ? "#9CA3AF" : "#3DC75A",
            }}
          >
            {isResending ? "Sending..." : "Resend"}
          </Text>
        </TouchableOpacity>
      </View>

      <Button
        title="Continue"
        onPress={handleContinue}
        isLoading={isLoading}
        textStyle={{ fontSize: 16, fontFamily: "NunitoSans_700Bold" }}
      />
    </Container>
  );
}
