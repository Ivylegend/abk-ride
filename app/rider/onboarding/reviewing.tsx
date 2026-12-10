import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import { palette } from "@/constants/theme";
import { getMyRiderProfile } from "@/lib/actions/riders.actions";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

const STEPS = ["Details received", "Identity check (NIN)", "Vehicle review"];

export default function ReviewingScreen() {
  const router = useRouter();
  const { data: profile } = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
    refetchInterval: 5000,
  });
  const status = profile?.kyc_status ?? "pending";

  useEffect(() => {
    if (status === "verified") router.replace("/rider/onboarding/success");
  }, [status, router]);

  const spin = useSharedValue(0);
  useEffect(() => {
    spin.set(withRepeat(withTiming(1, { duration: 2400, easing: Easing.linear }), -1));
  }, [spin]);
  const ring = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get() * 360}deg` }] }));

  const rejected = status === "rejected";

  return (
    <Container
      footer={
        rejected ? (
          <Button title="Update my details" onPress={() => router.replace("/rider/onboarding/personal-info")} />
        ) : (
          <Button title="Explore the app meanwhile" variant="outline" onPress={() => router.replace("/(drawer)")} />
        )
      }
    >
      <View className="flex-1 items-center justify-center">
        <View className="mb-8 h-28 w-28 items-center justify-center">
          {!rejected && (
            <Animated.View
              style={[
                { position: "absolute", width: 112, height: 112, borderRadius: 56, borderWidth: 3, borderColor: palette.brandSoft, borderTopColor: palette.brand },
                ring,
              ]}
            />
          )}
          <View className={`h-20 w-20 items-center justify-center rounded-full ${rejected ? "bg-danger-soft" : "bg-brand-soft"}`}>
            <Ionicons name={rejected ? "close" : "shield-checkmark"} size={36} color={rejected ? palette.danger : palette.brandDeep} />
          </View>
        </View>
        <Text className="text-center font-heading-extrabold text-[26px] text-ink">
          {rejected ? "We couldn't verify you" : "We're reviewing your profile"}
        </Text>
        <Text className="mt-2 px-4 text-center font-body text-[15px] leading-[22px] text-muted">
          {rejected
            ? "Some of your details didn't match. Check your NIN and vehicle information, then resubmit."
            : "This usually takes less than 24 hours. We'll notify you the moment you're approved."}
        </Text>

        {!rejected && (
          <View className="mt-8 w-full rounded-[22px] border border-line p-4">
            {STEPS.map((s, i) => (
              <View key={s} className={`flex-row items-center ${i ? "mt-3.5" : ""}`}>
                <View className={`mr-3 h-6 w-6 items-center justify-center rounded-full ${i === 0 ? "bg-brand" : "bg-canvas"}`}>
                  {i === 0 ? <Ionicons name="checkmark" size={14} color="#fff" /> : <View className="h-2 w-2 rounded-full bg-subtle" />}
                </View>
                <Text className={`font-body-semibold text-sm ${i === 0 ? "text-ink" : "text-muted"}`}>{s}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </Container>
  );
}
