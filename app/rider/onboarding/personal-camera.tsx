// This screen is no longer used in the onboarding flow.
// Personal picture capture has been removed from the rider onboarding process.
import { Redirect } from "expo-router";
import React from "react";

export default function PersonalCameraScreen() {
  return <Redirect href="/rider/onboarding/personal-info" />;
}
