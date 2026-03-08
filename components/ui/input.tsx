import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  isPassword?: boolean;
  disabled?: boolean;
}

const Input = ({
  label,
  error,
  isPassword,
  disabled,
  ...props
}: InputProps) => {
  const [showPassword, setShowPassword] = React.useState(false);

  return (
    <View className="mb-4 w-full">
      {label && (
        <Text
          className="mb-2 text-sm font-heading-semibold text-black"
          style={{ fontFamily: "NunitoSans_700Bold", fontSize: 14 }}
        >
          {label}
        </Text>
      )}
      <View className="relative">
        <TextInput
          className={`w-full rounded-xl border-[1px] border-gray-200 px-4 h-14 flex justify-center items-center text-base font-body ${
            disabled ? "bg-gray-100 text-gray-500" : "bg-white text-gray-900"
          } ${error ? "border-primary" : "focus:border-primary"}`}
          placeholderTextColor="#9CA3AF"
          secureTextEntry={isPassword && !showPassword}
          editable={!disabled}
          {...props}
          style={{ fontFamily: "NunitoSans_400Medium", fontSize: 16 }}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {isPassword && (
          <TouchableOpacity
            className="absolute right-4 top-4"
            onPress={() => setShowPassword(!showPassword)}
          >
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={20}
              color="#6B7280"
            />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text className="mt-1 text-xs text-primary">{error}</Text>}
    </View>
  );
};

export default Input;
