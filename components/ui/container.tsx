import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  View,
  ViewStyle,
} from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";

interface ContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  style?: StyleProp<ViewStyle>;
  className?: string;
  contentContainerClassName?: string;
  /** Sticky content rendered under the scroll area (e.g. a primary button). */
  footer?: React.ReactNode;
  edges?: Edge[];
  background?: "surface" | "canvas";
}

/**
 * Standard screen wrapper: safe area, keyboard avoidance, optional scrolling,
 * and a centred max-width column on wide screens (iPad / iPhone Duo).
 */
const Container = ({
  children,
  scrollable = true,
  style,
  className = "",
  contentContainerClassName = "",
  footer,
  edges = ["top", "bottom"],
  background = "surface",
}: ContainerProps) => {
  const { contentMaxWidth } = useAdaptiveLayout();
  const column = {
    width: "100%" as const,
    maxWidth: contentMaxWidth,
    alignSelf: "center" as const,
  };

  const content = (
    <View style={column} className={`flex-1 px-6 ${contentContainerClassName}`}>
      {children}
    </View>
  );

  return (
    <SafeAreaView
      edges={edges}
      className={`flex-1 ${background === "canvas" ? "bg-canvas" : "bg-surface"} ${className}`}
      style={style}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        {scrollable ? (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {content}
          </ScrollView>
        ) : (
          content
        )}
        {footer && (
          <View style={column} className="px-6 pb-2 pt-3">
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Container;
