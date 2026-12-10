import Button from "@/components/ui/button";
import { Avatar, IconButton, Stars } from "@/components/ui/primitives";
import RouteTimeline from "@/components/ui/route-timeline";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import { OrderRead } from "@/lib/actions/orders.actions";
import { formatEta, formatKm } from "@/lib/geo";
import { fullName, orderAmount, orderArt, riderAccount, riderProfile, serviceOf } from "@/lib/order-helpers";
import { vehicleLabel } from "@/lib/vehicles";
import { formatNaira, titleCase } from "@/utils/formatting";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Linking, Text, View } from "react-native";

export type TripPhase = "approaching" | "arrived" | "on_trip";

export const TripPanel = ({
  order,
  phase,
  distanceKm,
  etaMin,
  onChat,
  onCancel,
  onPay,
  cancelling,
}: {
  order: OrderRead;
  phase: TripPhase;
  distanceKm: number | null;
  etaMin: number | null;
  onChat: () => void;
  onCancel: () => void;
  onPay?: () => void;
  cancelling?: boolean;
}) => {
  const isRide = serviceOf(order) === "ride";
  const account = riderAccount(order.rider);
  const profile = riderProfile(order.rider);
  const phone = account?.phone_number;
  const vehicleDesc = [profile?.vehicle_color, profile?.vehicle_brand, profile?.vehicle_model]
    .filter(Boolean)
    .join(" ");

  const headline =
    phase === "arrived"
      ? isRide
        ? "Your rider has arrived"
        : "Courier is at pickup"
      : phase === "on_trip"
        ? isRide
          ? "Enjoy your ride"
          : "Your package is on the way"
        : isRide
          ? "Your rider is on the way"
          : "Courier heading to pickup";

  const sub =
    phase === "arrived"
      ? isRide
        ? "Meet them at the pickup point."
        : "Hand over the package and share your pickup code."
      : phase === "on_trip"
        ? `Arriving at ${order.dropoff_address.split(",")[0]}`
        : `Heading to ${order.pickup_address.split(",")[0]}`;

  const needsPayment =
    order.payment_method === "paystack" &&
    order.payment_status !== "paid" &&
    !!order.paystack_authorization_url;

  return (
    <View>
      {/* ETA header */}
      <View className="flex-row items-start">
        <View className="flex-1 pr-3">
          <Text className="font-heading-black text-[22px] leading-[28px] text-ink">{headline}</Text>
          <Text numberOfLines={1} className="mt-0.5 font-body text-sm text-muted">
            {sub}
          </Text>
        </View>
        <View className="items-center rounded-[18px] bg-ink px-3.5 py-2">
          <Text className="font-heading-black text-[20px] text-lime">
            {phase === "arrived" ? "Now" : etaMin != null ? etaMin : "—"}
          </Text>
          {phase !== "arrived" && (
            <Text className="font-body-bold text-[10px] text-white/70">min</Text>
          )}
        </View>
      </View>

      {phase !== "arrived" && distanceKm != null && (
        <View className="mt-3 flex-row items-center">
          <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas">
            <View
              style={{ width: `${Math.max(8, Math.min(100, 100 - distanceKm * 12))}%` }}
              className="h-full rounded-full bg-brand"
            />
          </View>
          <Text className="ml-3 font-body-bold text-xs text-ink">
            {formatKm(distanceKm)} · {formatEta(etaMin)}
          </Text>
        </View>
      )}

      {needsPayment && onPay && (
        <View className="mt-4 flex-row items-center rounded-[18px] bg-amber-soft p-3.5">
          <Ionicons name="card" size={20} color="#9A6400" />
          <Text className="ml-2.5 flex-1 font-body-semibold text-[13px] text-ink">
            Complete your in-app payment
          </Text>
          <Button title="Pay now" size="sm" variant="dark" onPress={onPay} />
        </View>
      )}

      {/* Rider card */}
      <View className="mt-4 rounded-[22px] border border-line p-3.5">
        <View className="flex-row items-center">
          <Avatar uri={account?.image?.url} name={fullName(account)} size={52} />
          <View className="ml-3 flex-1">
            <Text numberOfLines={1} className="font-heading-extrabold text-[16px] text-ink">
              {fullName(account, "Your rider")}
            </Text>
            <Stars value={profile?.avg_rating ?? 0} size={11} />
            <Text numberOfLines={1} className="mt-0.5 font-body text-xs text-muted">
              {vehicleDesc || vehicleLabel(profile?.vehicle_type)}
            </Text>
          </View>
          <View className="h-11 w-[66px]">
            <VehicleSide art={orderArt(order)} />
          </View>
        </View>

        {!!profile?.plate_number && (
          <View className="mt-3 flex-row items-center">
            <View className="rounded-[8px] border-2 border-ink bg-surface px-2.5 py-1">
              <Text className="font-body-extrabold text-[13px] tracking-[2px] text-ink">
                {profile.plate_number.toUpperCase()}
              </Text>
            </View>
            <Text className="ml-2.5 font-body text-xs text-muted">Check the plate before you board</Text>
          </View>
        )}

        <View className="mt-3.5 flex-row">
          <View className="flex-1 pr-1.5">
            <Button
              title="Message"
              icon="chatbubble-ellipses-outline"
              variant="soft"
              size="md"
              onPress={onChat}
            />
          </View>
          <View className="flex-1 pl-1.5">
            <Button
              title="Call"
              icon="call-outline"
              variant="dark"
              size="md"
              disabled={!phone}
              onPress={() => phone && Linking.openURL(`tel:${phone}`)}
            />
          </View>
        </View>
      </View>

      {/* Courier codes */}
      {!isRide && phase !== "on_trip" && (
        <View className="mt-3 flex-row items-center rounded-[20px] bg-brand-soft p-4">
          <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-brand">
            <Ionicons name="key" size={18} color="#FFFFFF" />
          </View>
          <View className="flex-1">
            <Text className="font-body-bold text-[13px] text-brand-ink">Pickup code</Text>
            <Text className="font-body text-xs text-brand-deep">
              {order.pickup_otp
                ? "Give this to the courier when they collect your package."
                : "Sent to your email and SMS. Share it with the courier at pickup."}
            </Text>
          </View>
          {!!order.pickup_otp && (
            <Text className="font-heading-black text-[22px] tracking-[3px] text-brand-ink">
              {order.pickup_otp}
            </Text>
          )}
        </View>
      )}
      {!isRide && phase === "on_trip" && (
        <View className="mt-3 flex-row items-center rounded-[20px] bg-canvas p-4">
          <Ionicons name="shield-checkmark" size={20} color={palette.brandDeep} />
          <Text className="ml-2.5 flex-1 font-body text-xs leading-[18px] text-muted">
            {order.recipient_name || "The receiver"} has a drop-off code. The courier needs it to
            complete the delivery.
          </Text>
        </View>
      )}

      {/* Route + fare */}
      <View className="mt-3 rounded-[22px] border border-line px-3.5 py-1">
        <RouteTimeline
          compact
          pickup={{ label: "Pickup", address: order.pickup_address }}
          dropoff={{ label: isRide ? "Destination" : "Drop-off", address: order.dropoff_address }}
        />
        <View className="mb-2.5 mt-1 flex-row items-center justify-between border-t border-line pt-2.5">
          <View className="flex-row items-center">
            <Ionicons
              name={order.payment_method === "paystack" ? "card-outline" : "cash-outline"}
              size={15}
              color={palette.muted}
            />
            <Text className="ml-1.5 font-body-semibold text-xs text-muted">
              {order.payment_method === "paystack" ? "Card / Transfer" : "Cash"}
              {order.payment_status ? ` · ${titleCase(order.payment_status)}` : ""}
            </Text>
          </View>
          <Text className="font-heading-extrabold text-base text-ink">
            {formatNaira(orderAmount(order))}
          </Text>
        </View>
      </View>

      {phase !== "on_trip" && (
        <Button
          title={isRide ? "Cancel ride" : "Cancel delivery"}
          variant="ghost"
          size="md"
          onPress={onCancel}
          isLoading={cancelling}
          textStyle={{ color: palette.danger }}
          className="mt-2"
        />
      )}
    </View>
  );
};

export const TripActionsBar = ({ onShare }: { onShare: () => void }) => (
  <IconButton icon="share-outline" accessibilityLabel="Share trip" onPress={onShare} />
);
