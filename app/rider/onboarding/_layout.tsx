import { palette } from "@/constants/theme";
import { Stack } from "expo-router";

export default function RiderOnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.surface },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="reviewing" options={{ gestureEnabled: false }} />
      <Stack.Screen name="success" options={{ gestureEnabled: false, animation: "fade" }} />
    </Stack>
  );
}
