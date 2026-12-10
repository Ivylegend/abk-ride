import { palette } from "@/constants/theme";
import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text, TextInput, type TextInputInstance, View } from "react-native";

interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  autoFocus?: boolean;
  error?: boolean;
}

/**
 * Single hidden TextInput driving a row of boxes. This supports paste and
 * iOS one-time-code autofill, which the old one-input-per-digit setup broke.
 */
const OtpInput = ({
  length = 6,
  value,
  onChange,
  onComplete,
  autoFocus = true,
  error,
}: OtpInputProps) => {
  const ref = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (value.length === length) onComplete?.(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, length]);

  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityLabel="Enter code">
      <View className="flex-row justify-between">
        {Array.from({ length }).map((_, i) => {
          const char = value[i] ?? "";
          const isActive = focused && i === Math.min(value.length, length - 1);
          const borderColor = error
            ? palette.danger
            : isActive
              ? palette.ink
              : char
                ? palette.lineStrong
                : palette.line;
          return (
            <View
              key={i}
              style={{
                borderColor,
                borderWidth: isActive || error ? 1.75 : 1,
                width: `${92 / length}%`,
              }}
              className="aspect-[0.86] items-center justify-center rounded-[16px] bg-canvas"
            >
              <Text className="font-heading-black text-[26px] text-ink">{char}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, "").slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        caretHidden
        style={{ position: "absolute", opacity: 0, width: 1, height: 1 }}
      />
    </Pressable>
  );
};

export default OtpInput;
