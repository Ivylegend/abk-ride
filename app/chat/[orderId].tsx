import { Avatar, IconButton } from "@/components/ui/primitives";
import { palette, shadows } from "@/constants/theme";
import {
  ChatMessage,
  getOrderMessages,
  sendOrderMessage,
  subscribeOrderChat,
} from "@/lib/actions/chat.actions";
import { getOrderById } from "@/lib/actions/orders.actions";
import { isNotImplemented } from "@/lib/client";
import { fullName, riderAccount, riderProfile } from "@/lib/order-helpers";
import { useAuthStore } from "@/store/auth-store";
import { useUserType } from "@/store/use-user-type";
import { formatTime } from "@/utils/formatting";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const QUICK_CUSTOMER = ["I'm at the pickup", "Please call me", "Where are you now?", "I'll be out in 2 mins"];
const QUICK_RIDER = ["I've arrived", "On my way", "I'm stuck in traffic", "Where exactly are you?"];

type LocalMessage = ChatMessage & { pending?: boolean; failed?: boolean };
const tempId = () => `local-${Date.now()}`;

export default function ChatScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user, accessToken } = useAuthStore();
  const userType = useUserType((s) => s.userType);
  const [draft, setDraft] = useState("");
  const [local, setLocal] = useState<LocalMessage[]>([]);

  const { data: order } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => getOrderById(orderId!),
    enabled: !!orderId,
  });

  const messagesQuery = useQuery({
    queryKey: ["chat", orderId],
    queryFn: () => getOrderMessages(orderId!),
    enabled: !!orderId,
    retry: (n, e) => !isNotImplemented(e) && n < 2,
    refetchInterval: (q) => (q.state.error ? false : 8000),
  });
  const unavailable = !!messagesQuery.error && isNotImplemented(messagesQuery.error);

  useEffect(() => {
    if (!orderId || !accessToken || unavailable) return;
    return subscribeOrderChat(accessToken, orderId, (m) => {
      queryClient.setQueryData<ChatMessage[]>(["chat", orderId], (old = []) =>
        old.some((x) => x.id === m.id) ? old : [...old, m],
      );
    });
  }, [orderId, accessToken, unavailable, queryClient]);

  const isRider = userType === "rider";
  const other = isRider ? order?.customer : riderAccount(order?.rider);
  const otherName = fullName(other, isRider ? "Customer" : "Your rider");
  const phone = isRider ? order?.customer?.phone_number || order?.recipient_phone : other?.phone_number;
  const plate = !isRider ? riderProfile(order?.rider)?.plate_number : null;

  const messages = useMemo(() => {
    const server = messagesQuery.data ?? [];
    const merged: LocalMessage[] = [...server, ...local.filter((l) => !server.some((s) => s.id === l.id))];
    return merged.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  }, [messagesQuery.data, local]);

  const call = () => phone && Linking.openURL(`tel:${phone}`).catch(() => {});
  const sms = (body: string) =>
    phone &&
    Linking.openURL(
      `sms:${phone}${Platform.OS === "ios" ? "&" : "?"}body=${encodeURIComponent(body)}`,
    ).catch(() => {});

  const send = async (text = draft) => {
    const body = text.trim();
    if (!body) return;
    setDraft("");
    if (unavailable) return sms(body);
    const temp: LocalMessage = {
      id: tempId(),
      order_id: orderId!,
      sender_id: user?.id ?? "",
      body,
      created_at: new Date().toISOString(),
      pending: true,
    };
    setLocal((l) => [...l, temp]);
    try {
      const saved = await sendOrderMessage(orderId!, body);
      setLocal((l) => l.filter((m) => m.id !== temp.id));
      queryClient.setQueryData<ChatMessage[]>(["chat", orderId], (old = []) => [...old, saved]);
    } catch (e) {
      if (isNotImplemented(e)) {
        setLocal((l) => l.filter((m) => m.id !== temp.id));
        sms(body);
      } else {
        setLocal((l) => l.map((m) => (m.id === temp.id ? { ...m, pending: false, failed: true } : m)));
      }
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      {/* Header */}
      <View
        style={[{ paddingTop: insets.top + 6 }, shadows.sm]}
        className="flex-row items-center border-b border-line bg-surface px-4 pb-3"
      >
        <IconButton icon="chevron-down" variant="soft" size={40} accessibilityLabel="Close chat" onPress={() => router.back()} />
        <Avatar uri={other?.image?.url} name={otherName} size={40} />
        <View className="ml-3 flex-1">
          <Text className="font-heading-bold text-[16px] text-ink" numberOfLines={1}>{otherName}</Text>
          <Text className="font-body text-xs text-muted" numberOfLines={1}>
            {plate ? `${plate} · ` : ""}Trip chat
          </Text>
        </View>
        <IconButton icon="call" variant="brand" size={42} accessibilityLabel="Call" onPress={call} />
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        {unavailable && (
          <View className="mx-4 mt-3 flex-row items-center rounded-2xl bg-info-soft px-3.5 py-3">
            <Ionicons name="information-circle" size={18} color={palette.info} />
            <Text className="ml-2 flex-1 font-body text-[13px] text-ink">
              In-app chat isn’t live yet. Messages will open as an SMS instead.
            </Text>
          </View>
        )}

        <FlatList
          inverted
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          keyboardDismissMode="interactive"
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-16" style={{ transform: [{ scaleY: -1 }] }}>
              <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-surface">
                <Ionicons name="chatbubbles-outline" size={24} color={palette.muted} />
              </View>
              <Text className="font-heading-bold text-[15px] text-ink">Say hello</Text>
              <Text className="mt-1 text-center font-body text-sm text-muted">
                Share landmarks or quick updates about the pickup.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const mine = item.sender_id === user?.id;
            return (
              <View className={`mb-2 max-w-[80%] ${mine ? "self-end" : "self-start"}`}>
                <View
                  style={{
                    backgroundColor: mine ? palette.ink : palette.surface,
                    borderBottomRightRadius: mine ? 6 : 20,
                    borderBottomLeftRadius: mine ? 20 : 6,
                  }}
                  className="rounded-[20px] px-3.5 py-2.5"
                >
                  <Text style={{ color: mine ? "#fff" : palette.ink }} className="font-body text-[15px] leading-5">
                    {item.body}
                  </Text>
                </View>
                <Text className={`mt-1 font-body text-[10px] text-muted ${mine ? "text-right" : ""}`}>
                  {item.failed ? "Not sent · tap send to retry" : item.pending ? "Sending…" : formatTime(item.created_at)}
                </Text>
              </View>
            );
          }}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          className="max-h-12 flex-grow-0"
          contentContainerStyle={{ paddingHorizontal: 12, alignItems: "center" }}
        >
          {(isRider ? QUICK_RIDER : QUICK_CUSTOMER).map((q) => (
            <Pressable key={q} onPress={() => send(q)} className="mx-1 rounded-full border border-line bg-surface px-3.5 py-2">
              <Text className="font-body-semibold text-[13px] text-ink">{q}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View
          style={{ paddingBottom: Math.max(insets.bottom, 10) }}
          className="flex-row items-end border-t border-line bg-surface px-3 pt-2.5"
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message"
            placeholderTextColor={palette.subtle}
            multiline
            className="mr-2 max-h-28 min-h-[44px] flex-1 rounded-[22px] bg-canvas px-4 py-3 font-body text-[15px] text-ink"
          />
          <Pressable
            onPress={() => send()}
            disabled={!draft.trim()}
            accessibilityLabel="Send message"
            style={{ backgroundColor: draft.trim() ? palette.brand : palette.line }}
            className="h-11 w-11 items-center justify-center rounded-full"
          >
            <Ionicons name="arrow-up" size={20} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
