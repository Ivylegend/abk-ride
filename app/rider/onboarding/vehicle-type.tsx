import AuthScaffold from "@/components/auth/auth-scaffold";
import Button from "@/components/ui/button";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import { RIDER_VEHICLES } from "@/lib/vehicles";
import { useRiderOnboarding } from "@/store/use-rider-onboarding";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";

export default function VehicleTypeScreen() {
  const router = useRouter();
  const { data, updateData } = useRiderOnboarding();
  const selected = data.vehicleType === "bicycle" ? "motorcycle" : data.vehicleType;

  return (
    <AuthScaffold
      step={{ step: 1, total: 3, label: "Vehicle" }}
      title="What will you drive?"
      subtitle="This decides which requests you receive."
      footer={
        <Button title="Continue" iconRight="arrow-forward" onPress={() => router.push("/rider/onboarding/personal-info")} />
      }
    >
      {RIDER_VEHICLES.map((v) => {
        const active = selected === v.value;
        return (
          <Pressable
            key={v.value}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              updateData({ vehicleType: v.value });
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            style={{
              borderWidth: active ? 2 : 1,
              borderColor: active ? palette.ink : palette.line,
              backgroundColor: active ? "#FAFCFB" : palette.surface,
            }}
            className="mb-3 flex-row items-center rounded-[22px] p-4"
          >
            <View className="mr-4 h-[68px] w-[104px] items-center justify-center rounded-[16px] bg-canvas px-1">
              <VehicleSide art={v.art} />
            </View>
            <View className="flex-1">
              <Text className="font-heading-extrabold text-[16px] text-ink">{v.label}</Text>
              <Text className="mt-0.5 font-body text-[13px] text-muted">{v.description}</Text>
              <Text className="mt-1.5 font-body-semibold text-[11px] text-brand-deep">{v.services}</Text>
            </View>
            <View
              style={{ borderColor: active ? palette.ink : palette.lineStrong, backgroundColor: active ? palette.ink : "transparent" }}
              className="ml-2 h-6 w-6 items-center justify-center rounded-full border-2"
            >
              {active && <Ionicons name="checkmark" size={14} color="#fff" />}
            </View>
          </Pressable>
        );
      })}
    </AuthScaffold>
  );
}
