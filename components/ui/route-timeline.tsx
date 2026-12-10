import { palette } from "@/constants/theme";
import React from "react";
import { Pressable, Text, View } from "react-native";

interface Stop {
  label: string;
  address?: string | null;
  placeholder?: string;
  meta?: string;
  onPress?: () => void;
}

/**
 * Pickup → dropoff route display: green dot, dashed connector, ink square.
 */
const RouteTimeline = ({
  pickup,
  dropoff,
  compact,
}: {
  pickup: Stop;
  dropoff: Stop;
  compact?: boolean;
}) => {
  const row = (stop: Stop, kind: "pickup" | "dropoff") => {
    const content = (
      <View className={`flex-1 ${compact ? "py-1.5" : "py-3"}`}>
        <Text className="font-body-semibold text-[11px] uppercase tracking-[1.2px] text-subtle">
          {stop.label}
        </Text>
        <Text
          numberOfLines={compact ? 1 : 2}
          className={`mt-0.5 font-body-semibold ${compact ? "text-[14px]" : "text-[15px]"} ${
            stop.address ? "text-ink" : "text-subtle"
          }`}
        >
          {stop.address || stop.placeholder}
        </Text>
      </View>
    );
    return (
      <View className="flex-row items-center">
        <View className="w-7 items-center">
          {kind === "pickup" ? (
            <View className="h-3.5 w-3.5 items-center justify-center rounded-full bg-brand">
              <View className="h-1.5 w-1.5 rounded-full bg-white" />
            </View>
          ) : (
            <View className="h-3.5 w-3.5 items-center justify-center rounded-[3px] bg-ink">
              <View className="h-1.5 w-1.5 rounded-[1px] bg-white" />
            </View>
          )}
        </View>
        {stop.onPress ? (
          <Pressable
            onPress={stop.onPress}
            accessibilityRole="button"
            className="flex-1 flex-row items-center"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            {content}
          </Pressable>
        ) : (
          content
        )}
        {stop.meta && (
          <Text className="ml-2 font-body-semibold text-xs text-muted">{stop.meta}</Text>
        )}
      </View>
    );
  };

  return (
    <View>
      {row(pickup, "pickup")}
      <View className="flex-row">
        <View className="w-7 items-center">
          {Array.from({ length: compact ? 2 : 3 }).map((_, i) => (
            <View
              key={i}
              style={{ backgroundColor: palette.lineStrong }}
              className="my-[2px] h-1 w-[2px] rounded-full"
            />
          ))}
        </View>
        <View className="ml-0 flex-1 justify-center">
          {!compact && <View className="h-[1px] bg-line" />}
        </View>
      </View>
      {row(dropoff, "dropoff")}
    </View>
  );
};

export default RouteTimeline;
