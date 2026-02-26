import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface ContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  style?: StyleProp<ViewStyle>;
  className?: string;
  contentContainerClassName?: string;
}

const Container = ({
  children,
  scrollable = true,
  style,
  className = "",
  contentContainerClassName = "",
}: ContainerProps) => {
  const content = (
    <View className={`flex-1 px-6 ${contentContainerClassName}`}>
      {children}
    </View>
  );

  return (
    <SafeAreaView className={`flex-1 bg-white ${className}`} style={style}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Container;
