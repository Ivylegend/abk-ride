import { palette } from "@/constants/theme";
import { Stack } from "expo-router";
import React from "react";

export default function SettingsLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }} />;
}
