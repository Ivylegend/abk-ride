import AppMap from "@/components/AppMap";
import RatingSheet from "@/components/customer/rating-sheet";
import { OtpSheet } from "@/components/rider/rider-panels";
import Button from "@/components/ui/button";
import { Avatar, Card, Divider, Stars, StatusPill } from "@/components/ui/primitives";
import RouteTimeline from "@/components/ui/route-timeline";
import ScreenHeader from "@/components/ui/screen-header";
import { palette } from "@/constants/theme";
import { useAdaptiveLayout } from "@/hooks/use-adaptive-layout";
import { useRoute } from "@/hooks/use-route";
import {
  ASSIGNED_STATUSES,
  getOrderById,
  isActiveStatus,
  ON_TRIP_STATUSES,
  verifyDropoffOtpAndCompleted,
  verifyPickupOtpAndInTransit,
} from "@/lib/actions/orders.actions";
import { getErrorMessage } from "@/lib/client";
import { formatKm } from "@/lib/geo";
import {
  dropoffOf,
  fullName,
  orderAmount,
  pickupOf,
  riderAccount,
  riderProfile,
  serviceOf,
  STATUS_LABEL,
  statusTone,
} from "@/lib/order-helpers";
import { getProduct, vehicleLabel } from "@/lib/vehicles";
import { useUserType } from "@/store/use-user-type";
import { formatDateTime, formatNaira, formatTime } from "@/utils/formatting";
import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OrderDetailsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isRider = useUserType((s) => s.userType === "rider");
  const { contentMaxWidth } = useAdaptiveLayout();
  const [otpKind, setOtpKind] = useState<"pickup" | "dropoff" | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [rating, setRating] = useState(false);

  const { data: order, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["order", id],
    queryFn: () => getOrderById(id!),
    enabled: !!id,
  });
  const pickup = order ? pickupOf(order) : null;
  const dropoff = order ? dropoffOf(order) : null;
  const route = useRoute(pickup, dropoff);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={palette.brand} />
      </SafeAreaView>
    );
  }
  if (!order) {
    return (
      <SafeAreaView className="flex-1 bg-canvas">
        <ScreenHeader title="Trip" />
        <Text className="mt-16 text-center font-body text-muted">We couldn’t find this trip.</Text>
      </SafeAreaView>
    );
  }

  const service = serviceOf(order);
  const isRide = service === "ride";
  const active = isActiveStatus(order.status);
  const product = getProduct(order.product_id);
  const riderAcc = riderAccount(order.rider);
  const riderProf = riderProfile(order.rider);
  const other = isRider ? order.customer : riderAcc;
  const phone = isRider ? order.customer?.phone_number || order.recipient_phone : riderAcc?.phone_number;
  const amount = orderAmount(order);
  const fee = Number(order.delivery_fee || 0);
  const canVerify = isRider && !isRide && (ASSIGNED_STATUSES.includes(order.status) || ON_TRIP_STATUSES.includes(order.status));

  const verify = async (code: string) => {
    if (!otpKind) return false;
    try {
      setVerifying(true);
      if (otpKind === "pickup") await verifyPickupOtpAndInTransit(order.id, code);
      else await verifyDropoffOtpAndCompleted(order.id, code);
      queryClient.invalidateQueries({ queryKey: ["order"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
      setOtpKind(null);
      return true;
    } catch (e) {
      Alert.alert("Code not accepted", getErrorMessage(e));
      return false;
    } finally {
      setVerifying(false);
    }
  };

  const timeline = [
    { label: "Requested", at: order.requested_at || order.created_at },
    { label: isRide ? "Rider assigned" : "Courier assigned", at: order.accepted_at },
    { label: isRide ? "Trip started" : "Picked up", at: order.picked_up_at },
    { label: order.status === "cancelled" ? "Cancelled" : isRide ? "Arrived" : "Delivered", at: order.cancelled_at || order.delivered_at },
  ];

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-canvas">
      <View style={{ maxWidth: contentMaxWidth, width: "100%", alignSelf: "center" }} className="flex-1">
        <ScreenHeader title={isRide ? "Ride details" : "Delivery details"} subtitle={formatDateTime(order.created_at)} />
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={palette.brand} />}
        >
          {/* Map */}
          <View className="mb-4 h-[200px] overflow-hidden rounded-[22px] border border-line">
            <AppMap
              pickup={pickup ? { coordinate: pickup } : null}
              dropoff={dropoff ? { coordinate: dropoff } : null}
              route={route.isRoad ? route.coordinates : undefined}
              approach={route.isRoad ? undefined : route.coordinates}
              fitKey={`${order.id}-${route.isRoad}`}
              edgePadding={{ top: 40, bottom: 40, left: 40, right: 40 }}
              scrollEnabled={false}
              zoomEnabled={false}
              pointerEvents="none"
            />
          </View>

          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <Text className="font-heading-extrabold text-[24px] text-ink">{amount ? formatNaira(amount) : "—"}</Text>
              <Text className="mt-0.5 font-body text-[13px] text-muted">
                {product?.title ?? (isRide ? "Ride" : "Delivery")}
                {route.distanceKm ? ` · ${formatKm(order.distance_km ?? route.distanceKm)}` : ""}
              </Text>
            </View>
            <StatusPill label={STATUS_LABEL[order.status]?.toUpperCase() ?? order.status} tone={statusTone(order.status)} dot={active} />
          </View>

          {/* Customer-side pickup code for courier orders */}
          {!isRider && !isRide && ASSIGNED_STATUSES.includes(order.status) && order.pickup_otp && (
            <Card className="mb-4 flex-row items-center">
              <View className="flex-1">
                <Text className="font-body text-xs uppercase tracking-wider text-muted">Pickup code</Text>
                <Text className="mt-1 font-heading-black text-[28px] tracking-[6px] text-ink">{order.pickup_otp}</Text>
              </View>
              <Ionicons name="key-outline" size={26} color={palette.brand} />
            </Card>
          )}

          {active && !isRider && (
            <Button title="Track live" icon="navigate" onPress={() => router.push({ pathname: "/history/track", params: { id: order.id } })} className="mb-4" />
          )}
          {canVerify && (
            <Button
              title={ON_TRIP_STATUSES.includes(order.status) ? "Enter drop-off code" : "Confirm pickup code"}
              icon="keypad"
              variant="dark"
              onPress={() => setOtpKind(ON_TRIP_STATUSES.includes(order.status) ? "dropoff" : "pickup")}
              className="mb-4"
            />
          )}

          {/* Person */}
          {other && (
            <Card className="mb-4">
              <View className="flex-row items-center">
                <Avatar uri={other.image?.url} name={fullName(other)} size={48} />
                <View className="ml-3 flex-1">
                  <Text className="font-heading-bold text-[16px] text-ink">{fullName(other)}</Text>
                  {!isRider && riderProf ? (
                    <Text className="mt-0.5 font-body text-xs text-muted">
                      {[riderProf.vehicle_color, riderProf.vehicle_brand, riderProf.vehicle_model].filter(Boolean).join(" ") || vehicleLabel(riderProf.vehicle_type)}
                      {riderProf.plate_number ? ` · ${riderProf.plate_number}` : ""}
                    </Text>
                  ) : (
                    <Text className="mt-0.5 font-body text-xs text-muted">{isRider ? (isRide ? "Passenger" : "Sender") : "Rider"}</Text>
                  )}
                  {!isRider && riderProf?.avg_rating ? <View className="mt-1"><Stars value={riderProf.avg_rating} size={11} /></View> : null}
                </View>
                {active && (
                  <>
                    <Pressable onPress={() => router.push(`/chat/${order.id}`)} className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-canvas" accessibilityLabel="Message">
                      <Ionicons name="chatbubble-ellipses" size={19} color={palette.ink} />
                    </Pressable>
                    <Pressable onPress={() => phone && Linking.openURL(`tel:${phone}`)} className="h-11 w-11 items-center justify-center rounded-full bg-brand" accessibilityLabel="Call">
                      <Ionicons name="call" size={19} color="#fff" />
                    </Pressable>
                  </>
                )}
              </View>
            </Card>
          )}

          <Card className="mb-4">
            <RouteTimeline
              pickup={{ label: "Pickup", address: order.pickup_address }}
              dropoff={{ label: isRide ? "Destination" : "Drop-off", address: order.dropoff_address }}
            />
            {!isRide && (
              <>
                <Divider className="my-3" />
                <Text className="font-body text-xs uppercase tracking-wider text-muted">Receiver</Text>
                <Text className="mt-1 font-body-semibold text-[15px] text-ink">{order.recipient_name || order.recipient_phone}</Text>
                {order.recipient_name ? <Text className="font-body text-[13px] text-muted">{order.recipient_phone}</Text> : null}
                {order.package_note ? <Text className="mt-2 font-body text-[13px] text-ink-2">“{order.package_note}”</Text> : null}
              </>
            )}
          </Card>

          <Card className="mb-4">
            <Text className="mb-3 font-heading-bold text-[15px] text-ink">Timeline</Text>
            {timeline.map((t, i) => (
              <View key={t.label} className="flex-row items-center py-1.5">
                <View className={`mr-3 h-2.5 w-2.5 rounded-full ${t.at ? "bg-brand" : "bg-line-strong"}`} />
                <Text className={`flex-1 font-body text-sm ${t.at ? "text-ink" : "text-subtle"}`}>{t.label}</Text>
                <Text className="font-body text-xs text-muted">{t.at ? formatTime(t.at) : "—"}</Text>
              </View>
            ))}
          </Card>

          <Card>
            <Text className="mb-3 font-heading-bold text-[15px] text-ink">Payment</Text>
            <Row label={isRide ? "Trip fare" : "Delivery fee"} value={formatNaira(fee || amount)} />
            {amount > fee && fee > 0 && <Row label="Service & fees" value={formatNaira(amount - fee)} />}
            <Divider className="my-2" />
            <Row label="Total" value={formatNaira(amount)} bold />
            <View className="mt-3 flex-row items-center">
              <Ionicons name={order.payment_method === "paystack" ? "card-outline" : "cash-outline"} size={16} color={palette.muted} />
              <Text className="ml-2 flex-1 font-body text-[13px] text-muted">
                {order.payment_method === "paystack" ? "Paid in app" : order.payment_method === "cash_on_delivery" ? "Cash" : "Not selected"}
              </Text>
              <StatusPill label={order.payment_status.toUpperCase()} tone={order.payment_status === "paid" ? "brand" : order.payment_status === "failed" ? "danger" : "neutral"} />
            </View>
          </Card>

          {!isRider && order.status === "delivered" && !order.rating && (
            <Button title="Rate this trip" icon="star" variant="soft" onPress={() => setRating(true)} className="mt-4" />
          )}
          <Button title="Get help with this trip" variant="ghost" icon="help-buoy-outline" onPress={() => router.push({ pathname: "/report", params: { orderId: order.id } })} className="mt-2" />
        </ScrollView>
      </View>

      <OtpSheet visible={!!otpKind} kind={otpKind ?? "pickup"} loading={verifying} onClose={() => setOtpKind(null)} onSubmit={verify} />
      <RatingSheet
        orderId={rating ? order.id : null}
        onDone={() => {
          setRating(false);
          refetch();
        }}
      />
    </SafeAreaView>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row items-center justify-between py-1">
      <Text className={`font-body text-sm ${bold ? "font-body-bold text-ink" : "text-muted"}`}>{label}</Text>
      <Text className={`text-sm text-ink ${bold ? "font-heading-extrabold" : "font-body-semibold"}`}>{value}</Text>
    </View>
  );
}
