import Button from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import SheetModal from "@/components/ui/sheet-modal";
import { palette } from "@/constants/theme";
import { getOrderById, rateOrder } from "@/lib/actions/orders.actions";
import { getErrorMessage, isNotImplemented } from "@/lib/client";
import { fullName, orderAmount, riderAccount, serviceOf } from "@/lib/order-helpers";
import { formatNaira } from "@/utils/formatting";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";

const TAGS = ["Polite", "Safe driving", "On time", "Clean vehicle", "Great chat", "Careful with item"];

/**
 * Shown after a trip/delivery completes. Rating is optional: "Skip" closes it.
 */
const RatingSheet = ({ orderId, onDone }: { orderId: string | null; onDone: () => void }) => {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data: order } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => getOrderById(orderId!),
    enabled: !!orderId,
  });

  const close = () => {
    setRating(0);
    setTags([]);
    setComment("");
    onDone();
  };

  const submit = async () => {
    if (!orderId || rating === 0) return;
    try {
      setSubmitting(true);
      await rateOrder(orderId, { rating, comment: comment.trim() || undefined, tags });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      close();
    } catch (e) {
      if (isNotImplemented(e)) {
        // Backend rating endpoint not live yet. Don't block the user.
        close();
      } else {
        Alert.alert("Couldn't send rating", getErrorMessage(e));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const account = order ? riderAccount(order.rider) : null;
  const isRide = order ? serviceOf(order) === "ride" : true;

  return (
    <SheetModal visible={!!orderId} onClose={close} dismissable>
      <View className="items-center">
        <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-brand">
          <Ionicons name="checkmark" size={30} color="#FFFFFF" />
        </View>
        <Text className="font-heading-black text-[24px] text-ink">
          {isRide ? "You've arrived" : "Delivered!"}
        </Text>
        {order && (
          <Text className="mt-1 font-body text-sm text-muted">
            {formatNaira(orderAmount(order))} ·{" "}
            {order.payment_method === "paystack" ? "Paid in-app" : "Pay cash to rider"}
          </Text>
        )}

        <View className="mt-5 flex-row items-center">
          <Avatar uri={account?.image?.url} name={fullName(account)} size={44} />
          <Text className="ml-3 font-body-semibold text-[15px] text-ink">
            How was {account?.first_name || "your rider"}?
          </Text>
        </View>

        <View className="mt-4 flex-row">
          {[1, 2, 3, 4, 5].map((i) => (
            <Pressable
              key={i}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setRating(i);
              }}
              hitSlop={6}
              accessibilityLabel={`${i} star${i > 1 ? "s" : ""}`}
              className="mx-1.5"
            >
              <Ionicons
                name={i <= rating ? "star" : "star-outline"}
                size={38}
                color={i <= rating ? palette.amber : palette.lineStrong}
              />
            </Pressable>
          ))}
        </View>
      </View>

      {rating > 0 && (
        <>
          <View className="mt-5 flex-row flex-wrap justify-center">
            {TAGS.map((t) => {
              const on = tags.includes(t);
              return (
                <Pressable
                  key={t}
                  onPress={() => setTags((prev) => (on ? prev.filter((x) => x !== t) : [...prev, t]))}
                  className={`m-1 rounded-full border px-3.5 py-2 ${
                    on ? "border-ink bg-ink" : "border-line bg-surface"
                  }`}
                >
                  <Text className={`font-body-semibold text-xs ${on ? "text-white" : "text-ink"}`}>
                    {t}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Anything else? (optional)"
            placeholderTextColor={palette.subtle}
            multiline
            className="mt-4 min-h-[80px] rounded-[16px] bg-canvas p-4 font-body text-[15px] text-ink"
            style={{ textAlignVertical: "top" }}
          />
        </>
      )}

      <View className="mt-5">
        <Button
          title="Submit rating"
          variant="dark"
          onPress={submit}
          disabled={rating === 0}
          isLoading={submitting}
        />
        <Button title="Skip" variant="ghost" size="md" onPress={close} className="mt-1" />
      </View>
    </SheetModal>
  );
};

export default RatingSheet;
