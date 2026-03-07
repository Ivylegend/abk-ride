import Button from "@/components/ui/button";
import { changePassword, forgotPassword } from "@/lib/actions/auth.actions";
import { getErrorMessage } from "@/lib/client";
import { useAuthStore } from "@/store/auth-store";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ChangePasswordScreen = () => {
  const router = useRouter();
  const { user } = useAuthStore();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert("Error", "All fields are required");
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      await changePassword({
        old_password: oldPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      Alert.alert("Success", "Password changed successfully");
      router.back();
    } catch (err: any) {
      Alert.alert("Error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!user?.email) {
      Alert.alert("Error", "Email not found. Please contact support.");
      return;
    }

    try {
      setLoading(true);
      await forgotPassword(user.email);
      Alert.alert("Success", "Password reset instructions sent to your email.");
      router.push({
        pathname: "/(auth)/verify" as any,
        params: { email: user.email, type: "forgot_password" },
      });
    } catch (err: any) {
      Alert.alert("Error", getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <Ionicons name="chevron-back" size={28} color="black" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-xl font-heading-bold text-black mr-8">
          Change Password
        </Text>
      </View>

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        <View className="mt-8 gap-y-6">
          <View>
            <View className="flex-row justify-between items-center mb-2 ml-1">
              <Text className="text-gray-500 font-body-bold">Old Password</Text>
              <TouchableOpacity onPress={handleForgotPassword}>
                <Text className="text-red-500 font-body-bold text-sm">
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </View>
            <View className="h-16 border border-gray-200 rounded-2xl bg-white px-4 flex-row items-center">
              <TextInput
                value={oldPassword}
                onChangeText={setOldPassword}
                placeholder="Enter Old Password"
                className="flex-1 text-lg font-body text-black"
                secureTextEntry={!showOldPassword}
                placeholderTextColor="#9CA3AF"
              />
              <TouchableOpacity
                onPress={() => setShowOldPassword(!showOldPassword)}
              >
                <Ionicons
                  name={showOldPassword ? "eye-outline" : "eye-off-outline"}
                  size={22}
                  color="#9CA3AF"
                />
              </TouchableOpacity>
            </View>
          </View>

          <View>
            <Text className="text-gray-500 font-body-bold mb-2 ml-1">
              New Password
            </Text>
            <View className="h-16 border border-gray-200 rounded-2xl bg-white px-4 flex-row items-center">
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Enter New Password"
                className="flex-1 text-lg font-body text-black"
                secureTextEntry={!showNewPassword}
                placeholderTextColor="#9CA3AF"
              />
              <TouchableOpacity
                onPress={() => setShowNewPassword(!showNewPassword)}
              >
                <Ionicons
                  name={showNewPassword ? "eye-outline" : "eye-off-outline"}
                  size={22}
                  color="#9CA3AF"
                />
              </TouchableOpacity>
            </View>
          </View>

          <View className="mb-8">
            <Text className="text-gray-500 font-body-bold mb-2 ml-1">
              Confirm New Password
            </Text>
            <View className="h-16 border border-gray-200 rounded-2xl bg-white px-4 flex-row items-center">
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm Password"
                className="flex-1 text-lg font-body text-black"
                secureTextEntry={!showConfirmPassword}
                placeholderTextColor="#9CA3AF"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <Ionicons
                  name={showConfirmPassword ? "eye-outline" : "eye-off-outline"}
                  size={22}
                  color="#9CA3AF"
                />
              </TouchableOpacity>
            </View>
          </View>

          <Button
            title="Change Password"
            onPress={handleChangePassword}
            isLoading={loading}
            className="bg-red-600 h-16 rounded-2xl"
            textStyle={{ fontFamily: "NunitoSans_700Bold", color: "white" }}
          />
        </View>
        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
};

export default ChangePasswordScreen;
