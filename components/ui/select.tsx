import { palette } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import SheetModal from "./sheet-modal";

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
  searchable?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}

const Select = ({
  label,
  error,
  placeholder,
  value,
  options,
  onSelect,
  searchable = options.length > 12,
  icon,
}: SelectProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(
    () =>
      query
        ? options.filter((o) =>
            o.label.toLowerCase().includes(query.toLowerCase()),
          )
        : options,
    [options, query],
  );

  return (
    <View className="mb-4 w-full">
      {label && (
        <Text className="mb-2 font-body-semibold text-[13px] text-muted">
          {label}
        </Text>
      )}
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        style={{
          borderColor: error ? palette.danger : palette.line,
          borderWidth: error ? 1.5 : 1,
        }}
        className="h-[56px] flex-row items-center rounded-[16px] bg-surface px-4"
      >
        {icon && (
          <Ionicons
            name={icon}
            size={19}
            color={palette.subtle}
            style={{ marginRight: 10 }}
          />
        )}
        <Text
          numberOfLines={1}
          className={`flex-1 font-body-medium text-base ${
            selected ? "text-ink" : "text-subtle"
          }`}
        >
          {selected ? selected.label : placeholder || "Select an option"}
        </Text>
        <Ionicons name="chevron-down" size={18} color={palette.muted} />
      </Pressable>
      {error && (
        <Text className="mt-1.5 font-body-medium text-xs text-danger">
          {error}
        </Text>
      )}

      <SheetModal
        visible={open}
        onClose={() => {
          setOpen(false);
          setQuery("");
        }}
        title={label || "Select"}
        maxHeightRatio={0.78}
      >
        {searchable && (
          <View className="mb-3 h-12 flex-row items-center rounded-[14px] bg-canvas px-4">
            <Ionicons name="search" size={18} color={palette.subtle} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor={palette.subtle}
              className="ml-2 flex-1 font-body-medium text-base text-ink"
              autoCorrect={false}
            />
          </View>
        )}
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.value}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0 }}
          renderItem={({ item }) => {
            const isActive = item.value === value;
            return (
              <Pressable
                onPress={() => {
                  onSelect(item.value);
                  setOpen(false);
                  setQuery("");
                }}
                className="flex-row items-center justify-between border-b border-line py-4"
              >
                <Text
                  className={`text-base ${
                    isActive
                      ? "font-body-bold text-ink"
                      : "font-body-medium text-ink-3"
                  }`}
                >
                  {item.label}
                </Text>
                {isActive && (
                  <Ionicons name="checkmark-circle" size={20} color={palette.brand} />
                )}
              </Pressable>
            );
          }}
        />
      </SheetModal>
    </View>
  );
};

export default Select;
