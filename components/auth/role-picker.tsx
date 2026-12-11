import { palette } from "@/constants/theme";
import type { UserType } from "@/store/use-user-type";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Pressable, Text, View } from "react-native";

const OPTIONS: { role: UserType; title: string; body: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { role: "customer", title: "Ride & send", body: "Book trips and deliveries", icon: "navigate" },
  { role: "rider", title: "Drive & earn", body: "Take trips with your vehicle", icon: "speedometer-outline" },
];

/** Choose the account type on sign-up. */
export default function RolePicker({ value, onChange }: { value: UserType; onChange: (r: UserType) => void }) {
  return (
    <View accessibilityRole="radiogroup" className="mb-5 flex-row">
      {OPTIONS.map((o, i) => {
        const selected = value === o.role;
        return (
          <Pressable
            key={o.role}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(o.role);
            }}
            style={{
              borderColor: selected ? palette.brand : palette.line,
              backgroundColor: selected ? palette.brandSoft : palette.surface,
              borderWidth: selected ? 1.5 : 1,
            }}
            className={`flex-1 rounded-[18px] p-3.5 ${i === 0 ? "mr-3" : ""}`}
          >
            <View className="flex-row items-center justify-between">
              <View
                style={{ backgroundColor: selected ? palette.brand : palette.canvas }}
                className="h-9 w-9 items-center justify-center rounded-full"
              >
                <Ionicons name={o.icon} size={17} color={selected ? "#fff" : palette.ink} />
              </View>
              <Ionicons
                name={selected ? "checkmark-circle" : "ellipse-outline"}
                size={20}
                color={selected ? palette.brand : palette.lineStrong}
              />
            </View>
            <Text className="mt-3 font-heading-bold text-[15px] text-ink">{o.title}</Text>
            <Text className="mt-0.5 font-body text-xs leading-4 text-muted">{o.body}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
