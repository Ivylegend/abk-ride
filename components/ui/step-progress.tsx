import React from "react";
import { Text, View } from "react-native";

/** Segmented progress bar used in onboarding flows. */
const StepProgress = ({
  step,
  total,
  label,
}: {
  step: number;
  total: number;
  label?: string;
}) => (
  <View className="px-1">
    <View className="flex-row">
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          className={`h-1.5 flex-1 rounded-full ${i < step ? "bg-brand" : "bg-line"} ${
            i < total - 1 ? "mr-1.5" : ""
          }`}
        />
      ))}
    </View>
    <Text className="mt-2 font-body-semibold text-xs text-muted">
      Step {step} of {total}
      {label ? ` · ${label}` : ""}
    </Text>
  </View>
);

export default StepProgress;
