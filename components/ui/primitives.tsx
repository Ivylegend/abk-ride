/**
 * Small shared building blocks used across screens.
 */
import { palette, shadows } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Pressable,
  StyleProp,
  Text,
  View,
  ViewStyle,
} from "react-native";

/* ------------------------------------------------------------------ */
/* IconButton                                                          */
/* ------------------------------------------------------------------ */

export const IconButton = ({
  icon,
  onPress,
  variant = "light",
  size = 46,
  accessibilityLabel,
  badge,
  style,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  variant?: "light" | "dark" | "soft" | "ghost" | "brand";
  size?: number;
  accessibilityLabel: string;
  badge?: boolean;
  style?: StyleProp<ViewStyle>;
}) => {
  const bg = {
    light: palette.surface,
    dark: palette.ink,
    soft: palette.canvas,
    ghost: "transparent",
    brand: palette.brand,
  }[variant];
  const color = variant === "dark" || variant === "brand" ? "#FFFFFF" : palette.ink;

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.8 : 1,
        },
        variant === "light" ? shadows.md : null,
        style,
      ]}
    >
      <Ionicons name={icon} size={size * 0.46} color={color} />
      {badge && (
        <View
          style={{ position: "absolute", top: size * 0.2, right: size * 0.22 }}
          className="h-2.5 w-2.5 rounded-full border-2 border-white bg-danger"
        />
      )}
    </Pressable>
  );
};

/* ------------------------------------------------------------------ */
/* Avatar                                                              */
/* ------------------------------------------------------------------ */

export const Avatar = ({
  uri,
  name,
  size = 48,
  ring,
}: {
  uri?: string | null;
  name?: string | null;
  size?: number;
  ring?: boolean;
}) => {
  const initials = (name || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: ring ? 2 : 0,
        borderColor: palette.surface,
      }}
      className="items-center justify-center overflow-hidden bg-brand-soft"
    >
      {uri ? (
        <Image source={uri} style={{ width: "100%", height: "100%" }} contentFit="cover" />
      ) : initials ? (
        <Text
          style={{ fontSize: size * 0.36 }}
          className="font-heading-extrabold text-brand-deep"
        >
          {initials}
        </Text>
      ) : (
        <Ionicons name="person" size={size * 0.5} color={palette.brandDeep} />
      )}
    </View>
  );
};

/* ------------------------------------------------------------------ */
/* StatusPill                                                          */
/* ------------------------------------------------------------------ */

type Tone = "brand" | "neutral" | "amber" | "danger" | "info" | "dark";

const TONES: Record<Tone, { bg: string; fg: string }> = {
  brand: { bg: palette.brandSoft, fg: palette.brandDeep },
  neutral: { bg: palette.canvas, fg: palette.muted },
  amber: { bg: palette.amberSoft, fg: "#9A6400" },
  danger: { bg: palette.dangerSoft, fg: palette.danger },
  info: { bg: palette.infoSoft, fg: palette.info },
  dark: { bg: palette.ink, fg: "#FFFFFF" },
};

export const StatusPill = ({
  label,
  tone = "brand",
  dot,
}: {
  label: string;
  tone?: Tone;
  dot?: boolean;
}) => {
  const t = TONES[tone];
  return (
    <View
      style={{ backgroundColor: t.bg }}
      className="flex-row items-center self-start rounded-full px-2.5 py-1"
    >
      {dot && (
        <View
          style={{ backgroundColor: t.fg }}
          className="mr-1.5 h-1.5 w-1.5 rounded-full"
        />
      )}
      <Text style={{ color: t.fg }} className="font-body-bold text-[11px] tracking-wide">
        {label}
      </Text>
    </View>
  );
};

/* ------------------------------------------------------------------ */
/* Card / SectionTitle / Divider                                       */
/* ------------------------------------------------------------------ */

export const Card = ({
  children,
  className = "",
  style,
  elevated,
}: {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
}) => (
  <View
    style={[elevated ? shadows.md : null, style]}
    className={`rounded-[22px] border border-line bg-surface p-4 ${className}`}
  >
    {children}
  </View>
);

export const SectionTitle = ({
  title,
  action,
  onAction,
  className = "",
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  className?: string;
}) => (
  <View className={`mb-3 flex-row items-center justify-between ${className}`}>
    <Text className="font-heading-extrabold text-[17px] text-ink">{title}</Text>
    {action && (
      <Pressable onPress={onAction} hitSlop={8}>
        <Text className="font-body-bold text-sm text-brand">{action}</Text>
      </Pressable>
    )}
  </View>
);

export const Divider = ({ className = "" }: { className?: string }) => (
  <View className={`h-[1px] bg-line ${className}`} />
);

/* ------------------------------------------------------------------ */
/* Stars                                                               */
/* ------------------------------------------------------------------ */

export const Stars = ({
  value,
  size = 14,
  showValue = true,
}: {
  value: number;
  size?: number;
  showValue?: boolean;
}) => (
  <View className="flex-row items-center">
    {[1, 2, 3, 4, 5].map((i) => (
      <Ionicons
        key={i}
        name={
          i <= Math.floor(value)
            ? "star"
            : i - value < 1 && i - value > 0
              ? "star-half"
              : "star-outline"
        }
        size={size}
        color={palette.amber}
        style={{ marginRight: 1 }}
      />
    ))}
    {showValue && (
      <Text className="ml-1.5 font-body-bold text-xs text-ink">
        {value ? value.toFixed(1) : "New"}
      </Text>
    )}
  </View>
);

/* ------------------------------------------------------------------ */
/* EmptyState                                                          */
/* ------------------------------------------------------------------ */

export const EmptyState = ({
  icon,
  title,
  message,
  action,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  action?: React.ReactNode;
}) => (
  <View className="items-center px-8 py-14">
    <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-canvas">
      <Ionicons name={icon} size={28} color={palette.muted} />
    </View>
    <Text className="text-center font-heading-extrabold text-lg text-ink">{title}</Text>
    {message && (
      <Text className="mt-1.5 text-center font-body text-sm leading-5 text-muted">
        {message}
      </Text>
    )}
    {action && <View className="mt-5">{action}</View>}
  </View>
);

/* ------------------------------------------------------------------ */
/* ListRow                                                             */
/* ------------------------------------------------------------------ */

export const ListRow = ({
  icon,
  label,
  description,
  onPress,
  right,
  destructive,
  hideChevron,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  destructive?: boolean;
  hideChevron?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    className="flex-row items-center py-3.5"
  >
    <View
      className={`mr-3.5 h-10 w-10 items-center justify-center rounded-[13px] ${
        destructive ? "bg-danger-soft" : "bg-canvas"
      }`}
    >
      <Ionicons
        name={icon}
        size={19}
        color={destructive ? palette.danger : palette.ink}
      />
    </View>
    <View className="flex-1">
      <Text
        className={`font-body-semibold text-[15px] ${
          destructive ? "text-danger" : "text-ink"
        }`}
      >
        {label}
      </Text>
      {description && (
        <Text className="mt-0.5 font-body text-xs text-muted">{description}</Text>
      )}
    </View>
    {right}
    {!hideChevron && !right && (
      <Ionicons name="chevron-forward" size={18} color={palette.subtle} />
    )}
  </Pressable>
);
