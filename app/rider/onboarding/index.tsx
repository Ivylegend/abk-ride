import AuthScaffold from "@/components/auth/auth-scaffold";
import Button from "@/components/ui/button";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import { useUserType } from "@/store/use-user-type";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Text, View } from "react-native";

const NEEDS: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string }[] = [
  { icon: "car-sport-outline", title: "Your vehicle", body: "Car, keke or motorcycle with a valid plate number" },
  { icon: "id-card-outline", title: "Your NIN", body: "11-digit National Identification Number for verification" },
  { icon: "card-outline", title: "A bank account", body: "Where your earnings are paid out" },
  { icon: "camera-outline", title: "A clear vehicle photo", body: "So customers can spot you at pickup" },
];

export default function RiderOnboardingIntro() {
  const router = useRouter();
  const { setUserType, setIntendedRole } = useUserType();

  return (
    <AuthScaffold
      eyebrow="Drive & earn"
      title="Become an ABK rider"
      subtitle="Takes about 5 minutes. Here's what you'll need:"
      onBack={() => {
        // Leaving onboarding returns to customer mode.
        setIntendedRole(null);
        setUserType("customer");
        if (router.canGoBack()) router.back();
        else router.replace("/(drawer)");
      }}
      footer={
        <Button
          title="Let's go"
          iconRight="arrow-forward"
          onPress={() => router.push("/rider/onboarding/vehicle-type")}
        />
      }
    >
      <View
        style={{ backgroundColor: palette.ink }}
        className="mb-6 h-[110px] flex-row items-end justify-center overflow-hidden rounded-[24px] pb-3"
      >
        <View style={{ width: 92, height: 58 }}>
          <VehicleSide art="motorcycle" />
        </View>
        <View style={{ width: 100, height: 64, marginHorizontal: 6 }}>
          <VehicleSide art="tricycle" />
        </View>
        <View style={{ width: 118, height: 66 }}>
          <VehicleSide art="car" />
        </View>
      </View>
      {NEEDS.map((n) => (
        <View key={n.title} className="mb-4 flex-row items-center">
          <View className="mr-3.5 h-11 w-11 items-center justify-center rounded-[14px] bg-brand-soft">
            <Ionicons name={n.icon} size={20} color={palette.brandDeep} />
          </View>
          <View className="flex-1">
            <Text className="font-heading-bold text-[15px] text-ink">{n.title}</Text>
            <Text className="mt-0.5 font-body text-[13px] text-muted">{n.body}</Text>
          </View>
        </View>
      ))}
    </AuthScaffold>
  );
}
