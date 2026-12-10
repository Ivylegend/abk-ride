import AuthScaffold from "@/components/auth/auth-scaffold";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { forgotPassword } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert } from "react-native";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const submit = async () => {
    const value = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(value)) return setError("Enter a valid email address");
    try {
      setIsLoading(true);
      await forgotPassword(value);
      router.push({ pathname: "/(auth)/verify", params: { flow: "reset", email: value } });
    } catch (e) {
      Alert.alert("Couldn't send code", getErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthScaffold
      eyebrow="Reset password"
      title="Forgot your password?"
      subtitle="Enter your account email and we'll send you a code to set a new one."
      footer={<Button title="Send code" onPress={submit} isLoading={isLoading} />}
    >
      <Input
        label="Email"
        icon="mail-outline"
        placeholder="you@school.edu.ng"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setError("");
        }}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoFocus
        returnKeyType="send"
        onSubmitEditing={submit}
      />
    </AuthScaffold>
  );
}
