import AuthScaffold from "@/components/auth/auth-scaffold";
import DemoNote from "@/components/auth/demo-note";
import Button from "@/components/ui/button";
import OtpInput from "@/components/ui/otp-input";
import { forgotPassword, sendOtp, verifyOtp, verifyResetOtp } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

const RESEND_SECONDS = 60;

export default function VerifyScreen() {
  const router = useRouter();
  const { email, flow = "register" } = useLocalSearchParams<{
    email: string;
    flow?: "register" | "reset" | "login";
  }>();
  const isReset = flow === "reset";
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async (value = code) => {
    if (value.length < 6 || isLoading) return;
    if (!email) return Alert.alert("Missing email", "Please go back and try again.");
    try {
      setIsLoading(true);
      if (isReset) {
        await verifyResetOtp({ email, otp_code: value });
        router.replace({ pathname: "/(auth)/reset-password", params: { email, otp: value } });
      } else {
        await verifyOtp({ email, otp_code: value });
        Alert.alert("Email verified", "Your account is ready. Sign in to continue.");
        router.replace("/(auth)/login");
      }
    } catch (e) {
      setError(true);
      Alert.alert("Invalid code", getErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  };

  const resend = async () => {
    if (!email || cooldown > 0) return;
    try {
      if (isReset) await forgotPassword(email);
      else await sendOtp({ email });
      setCode("");
      setError(false);
      setCooldown(RESEND_SECONDS);
    } catch (e) {
      Alert.alert("Couldn't resend", getErrorMessage(e));
    }
  };

  return (
    <AuthScaffold
      eyebrow={isReset ? "Reset password" : "Verify email"}
      title="Enter the 6-digit code"
      subtitle={
        <>
          We sent it to <Text className="font-body-bold text-ink">{email}</Text>. Check your spam
          folder if it isn’t in your inbox.
        </>
      }
      footer={<Button title="Verify" onPress={() => submit()} isLoading={isLoading} disabled={code.length < 6} />}
    >
      <OtpInput
        value={code}
        onChange={(v) => {
          setCode(v);
          setError(false);
        }}
        onComplete={submit}
        error={error}
        autoFocus
      />
      <View className="mt-6 flex-row items-center justify-center">
        <Text className="font-body text-sm text-muted">Didn’t get it? </Text>
        <Pressable onPress={resend} disabled={cooldown > 0} hitSlop={8}>
          <Text className={`font-body-bold text-sm ${cooldown > 0 ? "text-subtle" : "text-brand"}`}>
            {cooldown > 0 ? `Resend in 0:${String(cooldown).padStart(2, "0")}` : "Resend code"}
          </Text>
        </Pressable>
      </View>
      <DemoNote>Demo mode: no email is sent. Enter any 6 digits.</DemoNote>
    </AuthScaffold>
  );
}
