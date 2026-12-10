import { palette } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, LayoutChangeEvent, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const HEIGHT = 62;
const KNOB = HEIGHT - 10;
const THRESHOLD = 0.82;

interface SlideToConfirmProps {
  title: string;
  onConfirm: () => void;
  tone?: "brand" | "dark" | "danger";
  isLoading?: boolean;
  disabled?: boolean;
  /** Change to reset the knob (e.g. after a failed request). */
  resetKey?: unknown;
}

/** Deliberate "swipe to confirm" for irreversible trip actions. */
const SlideToConfirm = ({
  title,
  onConfirm,
  tone = "brand",
  isLoading,
  disabled,
  resetKey,
}: SlideToConfirmProps) => {
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const max = Math.max(0, width - KNOB - 10);
  const bg = tone === "dark" ? palette.ink : tone === "danger" ? palette.danger : palette.brand;

  useEffect(() => {
    if (!isLoading) x.set(withSpring(0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, isLoading]);

  const fire = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onConfirm();
  };

  const pan = usePanGesture({
    enabled: !disabled && !isLoading && max > 0,
    activeOffsetX: [-6, 6],
    onUpdate: (e) => {
      "worklet";
      x.set(Math.min(max, Math.max(0, e.translationX)));
    },
    onDeactivate: () => {
      "worklet";
      if (x.get() > max * THRESHOLD) {
        x.set(withSpring(max));
        runOnJS(fire)();
      } else {
        x.set(withSpring(0));
      }
    },
  });

  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const labelStyle = useAnimatedStyle(() => ({
    opacity: max ? interpolate(x.get(), [0, max * 0.7], [1, 0]) : 1,
  }));
  const fillStyle = useAnimatedStyle(() => ({ width: x.get() + KNOB + 10 }));

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: HEIGHT, borderRadius: HEIGHT / 2, backgroundColor: bg, opacity: disabled ? 0.5 : 1 }}
      className="justify-center overflow-hidden"
      accessibilityRole="adjustable"
      accessibilityLabel={title}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={() => !disabled && !isLoading && fire()}
    >
      <Animated.View
        style={[
          { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "rgba(255,255,255,0.14)" },
          fillStyle,
        ]}
      />
      <Animated.Text
        style={labelStyle}
        className="absolute w-full pl-10 text-center font-heading-bold text-[15px] text-white"
      >
        {title}
      </Animated.Text>
      <GestureDetector gesture={pan}>
        <Animated.View
          style={[{ width: KNOB, height: KNOB, borderRadius: KNOB / 2, marginLeft: 5 }, knobStyle]}
          className="items-center justify-center bg-white"
        >
          {isLoading ? (
            <ActivityIndicator color={bg} />
          ) : (
            <Ionicons name="chevron-forward" size={24} color={bg} />
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

export default SlideToConfirm;
