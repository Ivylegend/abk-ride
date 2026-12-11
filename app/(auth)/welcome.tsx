import { Logo } from "@/components/brand/logo";
import Button from "@/components/ui/button";
import { VehicleSide, VehicleArt } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import { useUserType } from "@/store/use-user-type";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useRef, useState } from "react";
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, type ScrollViewInstance, Text, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SLIDES: {
  eyebrow: string;
  title: string;
  body: string;
  art: VehicleArt[];
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    eyebrow: "Rides",
    title: "Get around campus,\nyour way.",
    body: "Bike, keke or car. See the price before you book and pick the rider you like.",
    art: ["motorcycle", "tricycle", "car"],
    icon: "navigate",
  },
  {
    eyebrow: "Courier",
    title: "Send anything,\ntracked live.",
    body: "Food, documents, packages. Codes at pickup and drop-off keep every delivery safe.",
    art: ["motorcycle", "tricycle"],
    icon: "cube",
  },
  {
    eyebrow: "Drive & earn",
    title: "Earn on your\nown schedule.",
    body: "Go online between lectures, take trips and deliveries, and get paid to your bank.",
    art: ["car", "luxury"],
    icon: "wallet",
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, contentMaxWidth } = useAdaptiveLayout();
  const pageWidth = width;
  const [index, setIndex] = useState(0);
  const [pagerHeight, setPagerHeight] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);
  const { setIntendedRole, setHasSeenWelcome, setUserType } = useUserType();

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth));

  const choose = (role: "customer" | "rider") => {
    setIntendedRole(role);
    setUserType(role);
    setHasSeenWelcome(true);
    router.push("/(auth)/register");
  };

  return (
    <View className="flex-1 bg-ink">
      <StatusBar style="light" />
      <LinearGradient
        colors={["#0F2A1C", palette.ink]}
        style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
      />
      <View style={{ paddingTop: insets.top + 12 }} className="flex-row items-center justify-between px-6">
        <Logo size={34} inverse />
        <Pressable
          onPress={() => {
            setHasSeenWelcome(true);
            router.push("/(auth)/login");
          }}
          hitSlop={10}
        >
          <Text className="font-body-bold text-sm text-white/80">Sign in</Text>
        </Pressable>
      </View>

      <View className="flex-1" onLayout={(e) => setPagerHeight(e.nativeEvent.layout.height)}>
        {pagerHeight > 0 && (
        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScroll}
          scrollEventThrottle={16}
          style={{ width, height: pagerHeight }}
          contentContainerStyle={{ height: pagerHeight }}
        >
          {SLIDES.map((s) => (
            <View
              key={s.eyebrow}
              style={{ width, height: pagerHeight, paddingHorizontal: Math.max(24, (width - contentMaxWidth) / 2) }}
              className="justify-end pb-6"
            >
              <View className="mb-8 flex-1 items-center justify-center">
                <View
                  style={{ backgroundColor: "rgba(200,241,105,0.08)" }}
                  className="h-[260px] w-[260px] items-center justify-center rounded-full"
                >
                  <View
                    style={{ backgroundColor: "rgba(200,241,105,0.1)" }}
                    className="h-[190px] w-[190px] rounded-full"
                  />
                  <View className="absolute flex-row items-end">
                    {s.art.map((a, i) => (
                      <View
                        key={a + i}
                        style={{
                          width: a === "car" || a === "luxury" ? 130 : 104,
                          height: a === "car" || a === "luxury" ? 74 : 64,
                          marginLeft: i ? -26 : 0,
                          zIndex: i === 1 ? 2 : 1,
                        }}
                      >
                        <VehicleSide art={a} />
                      </View>
                    ))}
                  </View>
                </View>
              </View>
              <View className="mb-3 flex-row items-center">
                <View style={{ backgroundColor: palette.lime }} className="mr-2 h-7 w-7 items-center justify-center rounded-full">
                  <Ionicons name={s.icon} size={14} color={palette.brandInk} />
                </View>
                <Text style={{ color: palette.lime }} className="font-body-bold text-xs uppercase tracking-[1.6px]">
                  {s.eyebrow}
                </Text>
              </View>
              <Text className="font-heading-extrabold text-[34px] leading-[40px] text-white">{s.title}</Text>
              <Text className="mt-3 font-body text-[15px] leading-[22px] text-white/70">{s.body}</Text>
            </View>
          ))}
        </ScrollView>
        )}
      </View>

      <Animated.View
        entering={FadeInUp.delay(150)}
        style={{ paddingBottom: Math.max(insets.bottom, 16), maxWidth: contentMaxWidth, width: "100%", alignSelf: "center" }}
        className="px-6"
      >
        <View className="mb-6 flex-row">
          {SLIDES.map((_, i) => (
            <Pressable
              key={i}
              onPress={() => scroller.current?.scrollTo({ x: i * pageWidth, animated: true })}
              hitSlop={6}
              style={{
                width: i === index ? 22 : 7,
                backgroundColor: i === index ? palette.lime : "rgba(255,255,255,0.25)",
              }}
              className="mr-1.5 h-[7px] rounded-full"
            />
          ))}
        </View>
        <Button title="Ride or send a package" variant="light" size="lg" iconRight="arrow-forward" onPress={() => choose("customer")} />
        <Pressable
          onPress={() => choose("rider")}
          className="mt-3 h-[58px] flex-row items-center justify-center rounded-[18px] border border-white/20"
        >
          <Ionicons name="speedometer-outline" size={19} color="#fff" />
          <Text className="ml-2 font-heading-bold text-[16px] text-white">Drive & earn with ABK</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}
