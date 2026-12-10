import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import Input from "@/components/ui/input";
import ScreenHeader from "@/components/ui/screen-header";
import { changePassword } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, View } from "react-native";

export default function ChangePasswordScreen() {
  const router = useRouter();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!oldPassword) e.old = "Enter your current password";
    if (newPassword.length < 8) e.new = "Use at least 8 characters";
    if (newPassword && newPassword === oldPassword) e.new = "Choose a different password";
    if (confirmPassword !== newPassword) e.confirm = "Passwords don't match";
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      setLoading(true);
      await changePassword({ old_password: oldPassword, new_password: newPassword, confirm_password: confirmPassword });
      Alert.alert("Password changed", "Use your new password next time you sign in.");
      router.back();
    } catch (err) {
      Alert.alert("Couldn't change password", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container contentContainerClassName="px-0" footer={<Button title="Update password" onPress={submit} isLoading={loading} />}>
      <ScreenHeader title="Change password" />
      <View className="px-6 pt-2">
        <Input label="Current password" icon="lock-closed-outline" value={oldPassword} onChangeText={setOldPassword} error={errors.old} isPassword autoComplete="current-password" />
        <Input label="New password" icon="key-outline" value={newPassword} onChangeText={setNewPassword} error={errors.new} isPassword autoComplete="new-password" textContentType="newPassword" />
        <Input label="Confirm new password" icon="key-outline" value={confirmPassword} onChangeText={setConfirmPassword} error={errors.confirm} isPassword autoComplete="new-password" textContentType="newPassword" />
      </View>
    </Container>
  );
}
