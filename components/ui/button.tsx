import { palette, shadows } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";

type Variant =
  | "primary"
  | "dark"
  | "outline"
  | "ghost"
  | "soft"
  | "danger"
  | "light"
  // legacy
  | "default";

type Size = "lg" | "md" | "sm";

export interface ButtonProps {
  title?: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  className?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children?: React.ReactNode;
  isLoading?: boolean;
  disabled?: boolean;
  haptic?: boolean;
  accessibilityLabel?: string;
}

const VARIANTS: Record<
  Exclude<Variant, "default">,
  { bg: string; border: string; text: string; spinner: string; shadow?: boolean }
> = {
  primary: { bg: palette.brand, border: palette.brand, text: "#FFFFFF", spinner: "#FFFFFF", shadow: true },
  dark: { bg: palette.ink, border: palette.ink, text: "#FFFFFF", spinner: "#FFFFFF", shadow: true },
  outline: { bg: "transparent", border: palette.lineStrong, text: palette.ink, spinner: palette.ink },
  ghost: { bg: "transparent", border: "transparent", text: palette.ink, spinner: palette.ink },
  soft: { bg: palette.brandSoft, border: palette.brandSoft, text: palette.brandDeep, spinner: palette.brandDeep },
  danger: { bg: palette.dangerSoft, border: palette.dangerSoft, text: palette.danger, spinner: palette.danger },
  light: { bg: "#FFFFFF", border: "#FFFFFF", text: palette.ink, spinner: palette.ink },
};

const SIZES: Record<Size, { height: number; px: number; font: number; icon: number; radius: number }> = {
  lg: { height: 58, px: 22, font: 16, icon: 20, radius: 18 },
  md: { height: 48, px: 18, font: 15, icon: 18, radius: 15 },
  sm: { height: 38, px: 14, font: 13, icon: 16, radius: 12 },
};

const Button = ({
  title,
  onPress,
  variant = "primary",
  size = "lg",
  icon,
  iconRight,
  className = "",
  style,
  textStyle,
  children,
  isLoading = false,
  disabled = false,
  haptic = true,
  accessibilityLabel,
}: ButtonProps) => {
  const v = VARIANTS[variant === "default" ? "primary" : variant];
  const s = SIZES[size];
  const inactive = disabled || isLoading;

  const [pressed, setPressed] = useState(false);
  const handlePress = () => {
    if (haptic) Haptics.selectionAsync().catch(() => {});
    onPress?.();
  };

  // NOTE: NativeWind drops a Pressable's function-style when className is set,
  // so layout classes go on a wrapper View and visuals use a plain style array.
  return (
    <View className={className} style={style}>
    <Pressable
      onPress={handlePress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive, busy: isLoading }}
      style={[
        {
          height: s.height,
          paddingHorizontal: s.px,
          borderRadius: s.radius,
          backgroundColor: disabled && !isLoading ? palette.line : v.bg,
          borderColor: disabled && !isLoading ? palette.line : v.border,
          borderWidth: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        v.shadow && !inactive ? shadows.sm : null,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={v.spinner} />
      ) : (
        children || (
          <View className="flex-row items-center justify-center">
            {icon && (
              <Ionicons
                name={icon}
                size={s.icon}
                color={disabled ? palette.subtle : v.text}
                style={{ marginRight: title ? 8 : 0 }}
              />
            )}
            {!!title && (
              <Text
                numberOfLines={1}
                style={[
                  {
                    fontFamily: "Manrope_700Bold",
                    fontSize: s.font,
                    color: disabled ? palette.subtle : v.text,
                    letterSpacing: 0.1,
                  },
                  textStyle,
                ]}
              >
                {title}
              </Text>
            )}
            {iconRight && (
              <Ionicons
                name={iconRight}
                size={s.icon}
                color={disabled ? palette.subtle : v.text}
                style={{ marginLeft: 8 }}
              />
            )}
          </View>
        )
      )}
    </Pressable>
    </View>
  );
};

export default Button;
