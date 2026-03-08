import Button from "@/components/ui/button";
import { createReport } from "@/lib/actions/report.actions";
import { useAuthStore } from "@/store/auth-store";
import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useNavigation, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ReportIssueScreen() {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { user } = useAuthStore();

  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert("Error", "Please enter a description for your issue.");
      return;
    }

    try {
      setIsLoading(true);
      await createReport({
        full_name: user?.first_name
          ? `${user.first_name} ${user.last_name || ""}`.trim()
          : "User",
        email: user?.email || "No Email Provided",
        description: description.trim(),
      });
      Alert.alert("Success", "Your report has been sent successfully.", [
        {
          text: "OK",
          onPress: () => {
            setDescription("");
            router.back();
          },
        },
      ]);
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-6 py-4">
        <TouchableOpacity
          onPress={() => navigation.openDrawer()}
          className="p-1"
        >
          <Ionicons name="menu" size={28} color="black" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-xl font-heading-bold text-black mr-8">
          Report an Issue
        </Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView className="flex-1 px-6 mt-6">
          <View className="mb-6">
            <Text
              style={{ fontFamily: "NunitoSans_700Bold", fontSize: 16 }}
              className="text-black mb-2"
            >
              Describe your issue
            </Text>
            <View className="border border-gray-100 rounded-2xl bg-white p-4 h-40">
              <TextInput
                placeholder="Enter Description"
                placeholderTextColor="#9CA3AF"
                multiline
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
                editable={!isLoading}
                className="font-body text-black text-base flex-1"
              />
            </View>
          </View>

          <Button
            title="Send Report"
            isLoading={isLoading}
            disabled={isLoading || !description.trim()}
            className={`h-14 items-center justify-center rounded-2xl ${
              !description.trim()
                ? "bg-gray-300 border-gray-300"
                : "bg-primary border-primary"
            }`}
            textStyle={{
              fontSize: 16,
              fontFamily: "NunitoSans_700Bold",
              color: !description.trim() ? "#9CA3AF" : "white",
            }}
            onPress={handleSubmit}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
