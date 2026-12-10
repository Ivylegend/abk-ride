import {
  Manrope_200ExtraLight,
  Manrope_300Light,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import {
  NunitoSans_300Light,
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
  NunitoSans_800ExtraBold,
  NunitoSans_900Black,
} from "@expo-google-fonts/nunito-sans";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import "react-native-reanimated";
import "./globals.css";
// Registers the rider background-location task at startup (must be global).
import "@/lib/background-location";

import { palette } from "@/constants/theme";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryProvider } from "@/providers/QueryProvider";
import { RealtimeProvider } from "@/providers/RealtimeProvider";

import { useAuthStore } from "@/store/auth-store";
import { useUserType } from "@/store/use-user-type";
import { DefaultTheme, Stack, ThemeProvider, useRouter, useSegments } from "expo-router";

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: palette.brand,
    background: palette.canvas,
    card: palette.surface,
    text: palette.ink,
    border: palette.line,
  },
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const { isAuthenticated, isLoading, initializeAuth, user } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    if (isLoading) return;
    const first = segments[0] as string | undefined;
    const inAuthGroup = first === "(auth)" || first === "splash";

    if (!isAuthenticated && !inAuthGroup) {
      router.replace("/splash");
    } else if (isAuthenticated && inAuthGroup) {
      const { intendedRole } = useUserType.getState();
      const isRider = user?.role === "rider" || (user as any)?.is_rider;
      // Someone who picked "Drive & earn" goes straight into rider onboarding.
      router.replace(intendedRole === "rider" && !isRider ? "/rider/onboarding" : "/(drawer)");
    }
  }, [isAuthenticated, isLoading, segments, router, user]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={navTheme}>
          <QueryProvider>
            <RealtimeProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: palette.canvas },
                  animation: "slide_from_right",
                }}
              >
                <Stack.Screen name="splash/index" options={{ animation: "fade" }} />
                <Stack.Screen name="(drawer)" options={{ animation: "fade" }} />
                <Stack.Screen name="chat/[orderId]" options={{ animation: "slide_from_bottom" }} />
              </Stack>
              <StatusBar style="dark" />
            </RealtimeProvider>
          </QueryProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    NunitoSans_300Light,
    NunitoSans_400Regular,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
    NunitoSans_800ExtraBold,
    NunitoSans_900Black,
    Manrope_200ExtraLight,
    Manrope_300Light,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return <RootLayoutNav />;
}
