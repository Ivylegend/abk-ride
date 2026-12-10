import AuthScaffold from "@/components/auth/auth-scaffold";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { resetPassword } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert } from "react-native";

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { email, otp } = useLocalSearchParams<{ email: string; otp: string }>();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (password.length < 8) e.password = "Use at least 8 characters";
    if (confirm !== password) e.confirm = "Passwords don't match";
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      setIsLoading(true);
      await resetPassword({ email, otp_code: otp, new_password: password, confirm_password: confirm });
      Alert.alert("Password updated", "Sign in with your new password.");
      router.dismissTo("/(auth)/login");
    } catch (err) {
      Alert.alert("Couldn't reset password", getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthScaffold
      eyebrow="Reset password"
      title="Choose a new password"
      subtitle="Make it something you haven't used before."
      footer={<Button title="Update password" onPress={submit} isLoading={isLoading} />}
    >
      <Input label="New password" icon="lock-closed-outline" value={password} onChangeText={setPassword} error={errors.password} isPassword autoComplete="new-password" textContentType="newPassword" placeholder="At least 8 characters" />
      <Input label="Confirm password" icon="lock-closed-outline" value={confirm} onChangeText={setConfirm} error={errors.confirm} isPassword autoComplete="new-password" textContentType="newPassword" placeholder="Repeat password" />
    </AuthScaffold>
  );
}
