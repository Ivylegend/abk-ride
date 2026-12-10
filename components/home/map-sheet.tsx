import { palette, shadows } from "@/constants/theme";
import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import React, { useEffect, useState } from "react";
import { LayoutChangeEvent, Pressable, ScrollView, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface MapSheetProps {
  children: React.ReactNode;
  /** Shown above the scroll area and kept visible when collapsed. */
  header?: React.ReactNode;
  /** Sticky action area at the bottom (e.g. primary CTA). */
  footer?: React.ReactNode;
  maxHeightRatio?: number;
  /** Reports the visible height so the map can pad its camera. */
  onHeightChange?: (h: number) => void;
  /** Collapse when the user starts panning the map. */
  collapseSignal?: number;
}

const SPRING = { damping: 22, stiffness: 220, mass: 0.9 };

/**
 * The floating panel over the map.
 *  - Phones / outer Duo screen: bottom sheet, drag the handle to peek/expand.
 *  - Wide windows (iPad, unfolded iPhone Duo): fixed side panel on the left
 *    so the map stays visible alongside the booking flow.
 */
const MapSheet = ({
  children,
  header,
  footer,
  maxHeightRatio = 0.62,
  onHeightChange,
  collapseSignal,
}: MapSheetProps) => {
  const insets = useSafeAreaInsets();
  const { isWide, height, panelWidth } = useAdaptiveLayout();
  const [collapsed, setCollapsed] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const translateY = useSharedValue(0);
  const PEEK = 0.62; // fraction of content hidden when collapsed

  // Collapse when the map is panned (adjust state during render, not in an effect).
  const [seenSignal, setSeenSignal] = useState(collapseSignal);
  if (collapseSignal !== seenSignal) {
    setSeenSignal(collapseSignal);
    if (collapseSignal && !isWide) setCollapsed(true);
  }

  useEffect(() => {
    if (isWide) {
      onHeightChange?.(0);
      return;
    }
    const offset = collapsed ? Math.max(0, contentHeight * PEEK - 40) : 0;
    translateY.set(withSpring(offset, SPRING));
    onHeightChange?.(Math.max(0, contentHeight - offset));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collapsed, contentHeight, isWide]);

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: (e) => {
      "worklet";
      const base = 0;
      translateY.set(Math.max(-20, base + e.translationY));
    },
    onDeactivate: (e) => {
      "worklet";
      const shouldCollapse = e.translationY > 50 || e.velocityY > 600;
      const shouldExpand = e.translationY < -30 || e.velocityY < -600;
      if (shouldCollapse) runOnJS(setCollapsed)(true);
      else if (shouldExpand) runOnJS(setCollapsed)(false);
      else translateY.set(withSpring(0, SPRING));
    },
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (Math.abs(h - contentHeight) > 2) setContentHeight(h);
  };

  if (isWide) {
    return (
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          top: insets.top + 76,
          bottom: Math.max(insets.bottom, 16),
          left: 16,
          width: panelWidth,
        }}
      >
        <View
          style={[shadows.lg, { maxHeight: "100%" }]}
          className="overflow-hidden rounded-[30px] bg-surface"
        >
          {header && <View className="px-5 pt-5">{header}</View>}
          <ScrollView
            contentContainerStyle={{ padding: 20, paddingTop: header ? 12 : 20 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
          {footer && <View className="border-t border-line px-5 pb-5 pt-3">{footer}</View>}
        </View>
      </View>
    );
  }

  return (
    <Animated.View
      onLayout={onLayout}
      style={[
        shadows.sheet,
        animatedStyle,
        {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          maxHeight: height * maxHeightRatio + insets.bottom,
          backgroundColor: palette.surface,
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          paddingBottom: Math.max(insets.bottom, 14),
        },
      ]}
    >
      <GestureDetector gesture={pan}>
        <Pressable
          onPress={() => setCollapsed((c) => !c)}
          accessibilityRole="adjustable"
          accessibilityLabel={collapsed ? "Expand panel" : "Collapse panel"}
          className="items-center pb-1 pt-2.5"
        >
          <View className="h-1.5 w-11 rounded-full bg-line-strong" />
        </Pressable>
      </GestureDetector>
      {header && <View className="px-5 pt-2">{header}</View>}
      <ScrollView
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: header ? 10 : 6, paddingBottom: 8 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEnabled={!collapsed}
      >
        {children}
      </ScrollView>
      {footer && <View className="px-5 pt-2">{footer}</View>}
    </Animated.View>
  );
};

export default MapSheet;
