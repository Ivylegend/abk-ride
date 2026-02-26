import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  Text,
  TextStyle,
  ViewStyle,
} from "react-native";

interface ButtonProps {
  title?: string;
  onPress?: () => void;
  variant?: "default" | "outline";
  className?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children?: React.ReactNode;
  isLoading?: boolean;
  disabled?: boolean;
}

const Button = ({
  title,
  onPress,
  variant = "default",
  className = "",
  style,
  textStyle,
  children,
  isLoading = false,
  disabled = false,
  ...props
}: ButtonProps) => {
  const isOutline = variant === "outline";

  const containerClasses = `
    flex-row items-center justify-center rounded-xl h-14 px-6 border-[1px]
    ${isOutline ? "bg-transparent border-primary" : "bg-primary border-primary"}
    ${disabled || isLoading ? "opacity-50" : "active:opacity-80"}
    ${className}
  `;

  const textClasses = `
    text-base font-heading-bold text-center
    ${isOutline ? "text-primary" : "text-white"}
  `;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || isLoading}
      className={containerClasses}
      style={style}
      {...props}
    >
      {isLoading ? (
        <ActivityIndicator color={isOutline ? "#D80606" : "#FFFFFF"} />
      ) : (
        <>
          {children || (
            <Text className={textClasses} style={textStyle}>
              {title}
            </Text>
          )}
        </>
      )}
    </Pressable>
  );
};

export default Button;
