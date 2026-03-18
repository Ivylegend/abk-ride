import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";

export interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps {
  label?: string;
  error?: string;
  placeholder?: string;
  value?: string;
  options: SelectOption[];
  onSelect: (value: string) => void;
}

const Select = ({
  label,
  error,
  placeholder,
  value,
  options,
  onSelect,
}: SelectProps) => {
  const [modalVisible, setModalVisible] = useState(false);

  const selectedOption = options.find((opt) => opt.value === value);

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
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        className={`w-full flex-row rounded-xl border-[1px] bg-white px-4 h-12 items-center justify-between ${
          error ? "border-primary" : "border-gray-200"
        }`}
      >
        <Text
          className={`text-base font-body ${
            selectedOption ? "text-gray-900" : "text-[#9CA3AF]"
          }`}
          style={{ fontFamily: "NunitoSans_400Medium", fontSize: 16 }}
        >
          {selectedOption
            ? selectedOption.label
            : placeholder || "Select an option..."}
        </Text>
        <Ionicons name="chevron-down" size={20} color="#6B7280" />
      </TouchableOpacity>
      {error && <Text className="mt-1 text-xs text-primary">{error}</Text>}

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl max-h-[70%]">
            <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
              <Text
                className="text-lg font-heading-bold"
                style={{ fontFamily: "NunitoSans_700Bold" }}
              >
                {label || "Select Option"}
              </Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                className="p-2"
              >
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <ScrollView className="p-4" keyboardShouldPersistTaps="handled">
              {options.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  className={`py-4 border-b border-gray-100 flex-row items-center justify-between`}
                  onPress={() => {
                    onSelect(option.value);
                    setModalVisible(false);
                  }}
                >
                  <Text
                    className={`text-base ${
                      value === option.value
                        ? "text-primary font-heading-bold"
                        : "text-gray-900 font-body"
                    }`}
                    style={{
                      fontFamily:
                        value === option.value
                          ? "NunitoSans_700Bold"
                          : "NunitoSans_400Medium",
                    }}
                  >
                    {option.label}
                  </Text>
                  {value === option.value && (
                    <Ionicons name="checkmark" size={20} color="#3DC75A" />
                  )}
                </TouchableOpacity>
              ))}
              <View className="h-10" />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default Select;
