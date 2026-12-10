import { palette } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import React, { forwardRef, useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  TextInputProps,
  type TextInputInstance,
  View,
} from "react-native";

export interface InputProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string;
  isPassword?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  right?: React.ReactNode;
  containerClassName?: string;
}

const Input = forwardRef<TextInputInstance, InputProps>(function Input(
  {
    label,
    hint,
    error,
    isPassword,
    disabled,
    icon,
    right,
    containerClassName = "",
    onFocus,
    onBlur,
    autoCapitalize = "none",
    ...props
  },
  ref,
) {
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? palette.danger
    : focused
      ? palette.ink
      : palette.line;

  return (
    <View className={`mb-4 w-full ${containerClassName}`}>
      {label && (
        <Text className="mb-2 font-body-semibold text-[13px] text-muted">
          {label}
        </Text>
      )}
      <View
        style={{
          borderColor,
          borderWidth: focused || error ? 1.5 : 1,
          backgroundColor: disabled ? palette.canvas : palette.surface,
        }}
        className="h-[56px] flex-row items-center rounded-[16px] px-4"
      >
        {icon && (
          <Ionicons
            name={icon}
            size={19}
            color={focused ? palette.ink : palette.subtle}
            style={{ marginRight: 10 }}
          />
        )}
        <TextInput
          ref={ref}
          placeholderTextColor={palette.subtle}
          secureTextEntry={isPassword && !showPassword}
          editable={!disabled}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
          style={[
            {
              flex: 1,
              height: "100%",
              fontFamily: "Manrope_500Medium",
              fontSize: 16,
              color: disabled ? palette.muted : palette.ink,
            },
            props.style,
          ]}
        />
        {isPassword && (
          <Pressable
            hitSlop={12}
            onPress={() => setShowPassword((s) => !s)}
            accessibilityLabel={showPassword ? "Hide password" : "Show password"}
          >
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={palette.muted}
            />
          </Pressable>
        )}
        {right}
      </View>
      {error ? (
        <Text className="mt-1.5 font-body-medium text-xs text-danger">
          {error}
        </Text>
      ) : hint ? (
        <Text className="mt-1.5 font-body text-xs text-subtle">{hint}</Text>
      ) : null}
    </View>
  );
});

export default Input;
