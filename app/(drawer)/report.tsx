import Button from "@/components/ui/button";
import { Ionicons } from "@expo/vector-icons";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { useNavigation, useRouter } from "expo-router";
import React from "react";
import {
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
            <Text className="text-sm font-heading-semibold text-black mb-2">
              Description
            </Text>
            <View className="border border-gray-100 rounded-2xl bg-white p-4 h-40">
              <TextInput
                placeholder="Enter Description"
                placeholderTextColor="#9CA3AF"
                multiline
                textAlignVertical="top"
                className="font-body text-black text-base flex-1"
              />
            </View>
          </View>

          <View className="mb-8">
            <Text className="text-sm font-heading-semibold text-black mb-2">
              Attach Image
            </Text>
            <View className="border border-gray-100 rounded-2xl bg-white py-2 px-4 h-16 justify-center">
              <TextInput
                placeholder="Enter your Email Address"
                placeholderTextColor="#9CA3AF"
                className="font-body text-black text-base"
              />
            </View>
          </View>

          <Button
            title="Send Report"
            className="h-16 bg-primary border-primary rounded-2xl"
            textStyle={{ fontSize: 18, fontFamily: "NunitoSans_700Bold" }}
            onPress={() => router.back()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
