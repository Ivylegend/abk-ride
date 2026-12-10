import { palette } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import type { DrawerNavigationProp } from "expo-router/drawer";
import { useNavigation, useRouter } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";

interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  /** "back" pops the stack, "menu" opens the drawer, "close" dismisses. */
  leading?: "back" | "menu" | "close" | "none";
  onLeadingPress?: () => void;
  right?: React.ReactNode;
  large?: boolean;
}

const ScreenHeader = ({
  title,
  subtitle,
  leading = "back",
  onLeadingPress,
  right,
  large,
}: ScreenHeaderProps) => {
  const router = useRouter();
  const navigation = useNavigation<DrawerNavigationProp<any>>();

  const handleLeading = () => {
    if (onLeadingPress) return onLeadingPress();
    if (leading === "menu") return navigation.openDrawer?.();
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const icon =
    leading === "menu" ? "menu" : leading === "close" ? "close" : "chevron-back";

  return (
    <View className="px-5 pb-2 pt-2">
      <View className="h-12 flex-row items-center">
        {leading !== "none" ? (
          <Pressable
            onPress={handleLeading}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={leading === "menu" ? "Open menu" : "Go back"}
            className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface"
          >
            <Ionicons name={icon} size={22} color={palette.ink} />
          </Pressable>
        ) : (
          <View className="w-11" />
        )}
        <View className="flex-1 items-center px-2">
          {!large && title && (
            <Text numberOfLines={1} className="font-heading-extrabold text-[17px] text-ink">
              {title}
            </Text>
          )}
          {!large && subtitle && (
            <Text numberOfLines={1} className="font-body text-xs text-muted">
              {subtitle}
            </Text>
          )}
        </View>
        <View className="min-w-11 items-end">{right}</View>
      </View>
      {large && title && (
        <View className="mt-4 px-1">
          <Text className="font-heading-black text-[30px] leading-[36px] text-ink">
            {title}
          </Text>
          {subtitle && (
            <Text className="mt-1.5 font-body text-[15px] leading-[22px] text-muted">
              {subtitle}
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

export default ScreenHeader;
