import { BRAND_DEEP, LogoMark } from "@/components/brand/logo";
import { palette } from "@/constants/theme";
import { useAuthStore } from "@/store/auth-store";
import { useUserType } from "@/store/use-user-type";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Continues the native splash (same mark, same size, same green) and adds the
 * wordmark and a route line while auth loads, then routes.
 */
export default function SplashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isLoading, isAuthenticated } = useAuthStore();
  const [hydrated, setHydrated] = useState(useUserType.persist.hasHydrated());

  useEffect(() => {
    if (hydrated) return;
    return useUserType.persist.onFinishHydration(() => setHydrated(true));
  }, [hydrated]);

  useEffect(() => {
    if (isLoading || !hydrated || isAuthenticated) return; // root layout handles signed-in users
    const t = setTimeout(() => {
      const seen = useUserType.getState().hasSeenWelcome;
      router.replace(seen ? "/(auth)/login" : "/(auth)/welcome");
    }, 1100);
    return () => clearTimeout(t);
  }, [isLoading, hydrated, isAuthenticated, router]);

  // A lime "route" sweeping under the wordmark while loading.
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.cubic) }), -1));
  }, [p]);
  const sweep = useAnimatedStyle(() => ({
    transform: [{ translateX: -60 + p.get() * 120 }],
    opacity: 0.4 + 0.6 * Math.sin(p.get() * Math.PI),
  }));

  return (
    <View style={{ flex: 1, backgroundColor: BRAND_DEEP }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={["rgba(22,163,74,0.55)", "rgba(11,107,48,0)", "rgba(7,70,31,0.6)"]}
        locations={[0, 0.55, 1]}
        style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
      />
      <View className="flex-1 items-center justify-center">
        {/* 180dp: matches the native splash imageWidth so the hand-off is seamless. */}
        <LogoMark size={180} />
      </View>
      <Animated.View
        entering={FadeInDown.delay(200).duration(500)}
        style={{ position: "absolute", bottom: insets.bottom + 48, left: 0, right: 0 }}
        className="items-center"
      >
        <Text className="font-heading-extrabold text-[24px] tracking-tight text-white">
          ABK<Text style={{ color: palette.lime }}> Ride</Text>
        </Text>
        <Text className="mt-1 font-body text-[13px] text-white/75">Rides & deliveries around campus</Text>
        <View className="mt-5 h-1 w-[120px] overflow-hidden rounded-full bg-white/15">
          <Animated.View style={[{ width: 60, height: 4, borderRadius: 2, backgroundColor: palette.lime }, sweep]} />
        </View>
      </Animated.View>
    </View>
  );
}
