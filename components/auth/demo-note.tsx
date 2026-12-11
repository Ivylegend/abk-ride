import { palette } from "@/constants/theme";
import { MOCK_API } from "@/lib/mock/config";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

/** Small hint shown only in demo mode (no backend). */
export default function DemoNote({ children }: { children: React.ReactNode }) {
  if (!MOCK_API) return null;
  return (
    <View className="mt-5 flex-row rounded-2xl bg-brand-soft px-3.5 py-3">
      <Ionicons name="flask-outline" size={16} color={palette.brandDeep} style={{ marginTop: 1 }} />
      <Text className="ml-2 flex-1 font-body text-xs leading-5 text-brand-deep">{children}</Text>
    </View>
  );
}
