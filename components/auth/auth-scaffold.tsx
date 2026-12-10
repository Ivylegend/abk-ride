import { LogoTile } from "@/components/brand/logo";
import Container from "@/components/ui/container";
import { IconButton } from "@/components/ui/primitives";
import StepProgress from "@/components/ui/step-progress";
import { useRouter } from "expo-router";
import React from "react";
import { Text, View } from "react-native";

interface AuthScaffoldProps {
  eyebrow?: string;
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onBack?: (() => void) | null;
  step?: { step: number; total: number; label?: string };
  right?: React.ReactNode;
}

/** Shared layout for auth & onboarding forms. */
export default function AuthScaffold({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  onBack,
  step,
  right,
}: AuthScaffoldProps) {
  const router = useRouter();
  const back =
    onBack === null
      ? null
      : (onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/(auth)/welcome"))));

  return (
    <Container footer={footer} contentContainerClassName="pb-6">
      <View className="mb-6 mt-2 h-11 flex-row items-center justify-between">
        {back ? (
          <IconButton icon="chevron-back" variant="soft" size={42} accessibilityLabel="Back" onPress={back} />
        ) : (
          <View />
        )}
        {right ?? <LogoTile size={34} />}
      </View>
      {step && (
        <View className="mb-5">
          <StepProgress step={step.step} total={step.total} label={step.label} />
        </View>
      )}
      {eyebrow && (
        <Text className="mb-2 font-body-bold text-xs uppercase tracking-[1.6px] text-brand">{eyebrow}</Text>
      )}
      <Text className="font-heading-extrabold text-[30px] leading-[36px] text-ink">{title}</Text>
      {subtitle ? (
        <Text className="mt-2 font-body text-[15px] leading-[22px] text-muted">{subtitle}</Text>
      ) : null}
      <View className="mt-8 flex-1">{children}</View>
    </Container>
  );
}
