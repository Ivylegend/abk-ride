import Button from "@/components/ui/button";
import Container from "@/components/ui/container";
import ScreenHeader from "@/components/ui/screen-header";
import { palette } from "@/constants/theme";
import { createReport } from "@/lib/actions/report.actions";
import { getErrorMessage } from "@/lib/client";
import { fullName } from "@/lib/order-helpers";
import { useAuthStore } from "@/store/auth-store";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Linking, Pressable, Text, TextInput, View } from "react-native";

const TOPICS: { id: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "trip", label: "Trip issue", icon: "navigate-outline" },
  { id: "payment", label: "Payment", icon: "card-outline" },
  { id: "package", label: "Lost / damaged item", icon: "cube-outline" },
  { id: "safety", label: "Safety concern", icon: "shield-outline" },
  { id: "rider", label: "Rider behaviour", icon: "person-outline" },
  { id: "app", label: "App problem", icon: "phone-portrait-outline" },
];

export default function ReportScreen() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { user } = useAuthStore();
  const [topic, setTopic] = useState<string | null>(orderId ? "trip" : null);
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const submit = async () => {
    if (!topic) return Alert.alert("Pick a topic", "Tell us what the issue is about.");
    if (description.trim().length < 10) return Alert.alert("Add a few details", "Describe what happened so we can help.");
    try {
      setIsLoading(true);
      const label = TOPICS.find((t) => t.id === topic)?.label;
      await createReport({
        full_name: fullName(user, "User"),
        email: user?.email || "No email provided",
        description: `[${label}]${orderId ? ` Order ${orderId}:` : ""} ${description.trim()}`,
      });
      Alert.alert("Report sent", "Thanks. Our support team will get back to you by email.", [
        { text: "Done", onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert("Couldn't send report", getErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container
      background="canvas"
      contentContainerClassName="px-0"
      footer={<Button title="Send report" onPress={submit} isLoading={isLoading} />}
    >
      <ScreenHeader leading={orderId ? "back" : "menu"} title="Help & report" subtitle="We usually reply within a few hours." large />
      <View className="px-5">
        {topic === "safety" && (
          <Pressable onPress={() => Linking.openURL("tel:112")} className="mb-4 flex-row items-center rounded-2xl bg-danger p-4">
            <Ionicons name="alert-circle" size={22} color="#fff" />
            <View className="ml-3 flex-1">
              <Text className="font-heading-bold text-[15px] text-white">In immediate danger?</Text>
              <Text className="font-body text-[13px] text-white/90">Tap to call emergency services (112)</Text>
            </View>
          </Pressable>
        )}
        <Text className="mb-2.5 font-heading-bold text-[15px] text-ink">What’s it about?</Text>
        <View className="-mx-1 mb-5 flex-row flex-wrap">
          {TOPICS.map((t) => {
            const active = topic === t.id;
            return (
              <Pressable key={t.id} onPress={() => setTopic(t.id)} className="w-1/2 p-1">
                <View
                  style={{ borderColor: active ? palette.ink : palette.line, borderWidth: active ? 2 : 1 }}
                  className="flex-row items-center rounded-2xl bg-surface px-3.5 py-3.5"
                >
                  <Ionicons name={t.icon} size={18} color={active ? palette.ink : palette.muted} />
                  <Text className="ml-2 flex-1 font-body-semibold text-[13px] text-ink" numberOfLines={1}>{t.label}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Text className="mb-2.5 font-heading-bold text-[15px] text-ink">Tell us what happened</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Include times, places and anything that helps us understand."
          placeholderTextColor={palette.subtle}
          multiline
          textAlignVertical="top"
          className="min-h-[160px] rounded-[18px] border border-line bg-surface p-4 font-body text-[15px] leading-[22px] text-ink"
        />
        {orderId && <Text className="mt-2 font-body text-xs text-muted">This report will be linked to your trip.</Text>}
      </View>
    </Container>
  );
}
