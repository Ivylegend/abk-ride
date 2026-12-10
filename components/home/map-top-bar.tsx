import { IconButton } from "@/components/ui/primitives";
import { shadows } from "@/constants/theme";
import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import type { DrawerNavigationProp } from "expo-router/drawer";
import { useNavigation } from "expo-router";
import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface MapTopBarProps {
  onBack?: () => void;
  onRecenter?: () => void;
  onShare?: () => void;
  title?: string;
  /** Center pill content (e.g. online status for riders). */
  center?: React.ReactNode;
  right?: React.ReactNode;
  sheetHeight?: number;
}

/** Floating controls over the map: menu/back, title pill, recenter. */
const MapTopBar = ({
  onBack,
  onRecenter,
  onShare,
  title,
  center,
  right,
  sheetHeight = 300,
}: MapTopBarProps) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { isWide } = useAdaptiveLayout();

  return (
    <>
      <View
        pointerEvents="box-none"
        style={{ position: "absolute", top: insets.top + 8, left: 16, right: 16 }}
        className="flex-row items-center"
      >
        {onBack ? (
          <IconButton icon="arrow-back" accessibilityLabel="Back" onPress={onBack} />
        ) : (
          <IconButton
            icon="menu"
            accessibilityLabel="Open menu"
            onPress={() => navigation.openDrawer?.()}
          />
        )}
        <View pointerEvents="box-none" className="flex-1 items-center px-3">
          {center ??
            (title ? (
              <View style={shadows.md} className="rounded-full bg-surface px-4 py-2.5">
                <Text className="font-body-bold text-sm text-ink">{title}</Text>
              </View>
            ) : null)}
        </View>
        {right ??
          (onShare ? (
            <IconButton icon="share-outline" accessibilityLabel="Share trip" onPress={onShare} />
          ) : (
            <View style={{ width: 46 }} />
          ))}
      </View>

      {onRecenter && (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            right: 16,
            bottom: isWide ? Math.max(insets.bottom, 16) + 8 : sheetHeight + 14,
          }}
        >
          <IconButton icon="locate" accessibilityLabel="Recenter map" onPress={onRecenter} />
        </View>
      )}
    </>
  );
};

export default MapTopBar;
