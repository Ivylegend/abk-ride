// This screen is no longer used in the onboarding flow.
// The personal info and legal info have been merged into personal-info.tsx.
import { Redirect } from "expo-router";
import React from "react";

export default function LegalInfoScreen() {
  return <Redirect href="/rider/onboarding/personal-info" />;
}
