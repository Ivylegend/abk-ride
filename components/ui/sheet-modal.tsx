import { palette } from "@/constants/theme";
import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface SheetModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxHeightRatio?: number;
  dismissable?: boolean;
}

/**
 * Bottom sheet style modal. On wide screens (iPad, iPhone Duo inner display)
 * it becomes a centred card instead of a full-width sheet.
 */
const SheetModal = ({
  visible,
  onClose,
  title,
  subtitle,
  children,
  maxHeightRatio = 0.9,
  dismissable = true,
}: SheetModalProps) => {
  const insets = useSafeAreaInsets();
  const { isWide, height } = useAdaptiveLayout();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isWide ? "fade" : "slide"}
      onRequestClose={dismissable ? onClose : undefined}
      statusBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View
          style={{
            flex: 1,
            justifyContent: isWide ? "center" : "flex-end",
            alignItems: "center",
            backgroundColor: "rgba(11,18,16,0.45)",
          }}
        >
          <Pressable
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
            onPress={dismissable ? onClose : undefined}
            accessibilityLabel="Close"
          />
          <View
            style={{
              width: "100%",
              maxWidth: isWide ? 520 : undefined,
              maxHeight: height * maxHeightRatio,
              backgroundColor: palette.surface,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              borderBottomLeftRadius: isWide ? 32 : 0,
              borderBottomRightRadius: isWide ? 32 : 0,
              paddingHorizontal: 22,
              paddingTop: 10,
              paddingBottom: isWide ? 24 : Math.max(insets.bottom, 16) + 8,
            }}
          >
            {!isWide && (
              <View className="mb-3 items-center">
                <View className="h-1.5 w-11 rounded-full bg-line-strong" />
              </View>
            )}
            {(title || dismissable) && (
              <View className="mb-4 mt-2 flex-row items-start">
                <View className="flex-1 pr-3">
                  {title && (
                    <Text className="font-heading-extrabold text-[22px] text-ink">
                      {title}
                    </Text>
                  )}
                  {subtitle && (
                    <Text className="mt-1 font-body text-sm leading-5 text-muted">
                      {subtitle}
                    </Text>
                  )}
                </View>
                {dismissable && (
                  <Pressable
                    onPress={onClose}
                    hitSlop={10}
                    accessibilityLabel="Close"
                    className="h-9 w-9 items-center justify-center rounded-full bg-canvas"
                  >
                    <Ionicons name="close" size={18} color={palette.ink} />
                  </Pressable>
                )}
              </View>
            )}
            {children}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default SheetModal;
