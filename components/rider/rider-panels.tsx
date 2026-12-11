import Button from "@/components/ui/button";
import OtpInput from "@/components/ui/otp-input";
import { Avatar, StatusPill } from "@/components/ui/primitives";
import RouteTimeline from "@/components/ui/route-timeline";
import SheetModal from "@/components/ui/sheet-modal";
import SlideToConfirm from "@/components/ui/slide-to-confirm";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import { ON_TRIP_STATUSES, OrderRead } from "@/lib/actions/orders.actions";
import { RiderDetail } from "@/lib/actions/riders.actions";
import { distanceKm, formatEta, formatKm, LatLng, roadKm } from "@/lib/geo";
import { fullName, orderAmount, orderArt, pickupOf, dropoffOf, serviceOf } from "@/lib/order-helpers";
import { artForVehicleType, getProduct, vehicleLabel } from "@/lib/vehicles";
import { formatNaira } from "@/utils/formatting";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

/* ------------------------------------------------------------------ */

export function SetupRequiredCard({ started, onPress }: { started: boolean; onPress: () => void }) {
  return (
    <View className="pb-2">
      <View className="mb-4 h-[86px] flex-row items-end justify-between rounded-[22px] bg-ink px-5 pb-3">
        {(["motorcycle", "tricycle", "car"] as const).map((a) => (
          <View key={a} style={{ width: a === "car" ? 96 : 74, height: 54 }}>
            <VehicleSide art={a} />
          </View>
        ))}
      </View>
      <Text className="font-heading-extrabold text-[22px] text-ink">
        {started ? "Finish your rider profile" : "Start earning with ABK"}
      </Text>
      <Text className="mt-1.5 font-body text-sm leading-5 text-muted">
        {started
          ? "Add your vehicle details and photo so customers know who's coming."
          : "Register your car, keke or motorcycle, verify your ID and get paid straight to your bank."}
      </Text>
      <Button
        title={started ? "Continue setup" : "Become a rider"}
        iconRight="arrow-forward"
        onPress={onPress}
        className="mt-5"
      />
    </View>
  );
}

/* ------------------------------------------------------------------ */

export function RiderStatsRow({ profile }: { profile: RiderDetail }) {
  const items = [
    { label: "Earnings", value: formatNaira(profile.total_profits || profile.total_amount || 0) },
    { label: "Trips", value: String(profile.total_jobs ?? 0) },
    { label: "Rating", value: profile.avg_rating ? profile.avg_rating.toFixed(1) : "New" },
  ];
  return (
    <View className="flex-row rounded-[20px] bg-canvas p-1">
      {items.map((it, i) => (
        <View
          key={it.label}
          className={`flex-1 items-center rounded-[16px] py-3 ${i === 0 ? "bg-surface" : ""}`}
        >
          <Text className="font-heading-extrabold text-[17px] text-ink" numberOfLines={1}>
            {it.value}
          </Text>
          <Text className="mt-0.5 font-body text-[11px] uppercase tracking-wider text-muted">
            {it.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */

export function OfflinePanel({
  profile,
  onGoOnline,
  busy,
}: {
  profile: RiderDetail;
  onGoOnline: () => void;
  busy: boolean;
}) {
  return (
    <View>
      <View className="mb-4 flex-row items-center">
        <View style={{ width: 92, height: 56 }} className="mr-3">
          <VehicleSide art={artForVehicleType(profile.vehicle_type)} />
        </View>
        <View className="flex-1">
          <Text className="font-heading-extrabold text-[20px] text-ink">You’re offline</Text>
          <Text className="mt-0.5 font-body text-sm text-muted">
            {vehicleLabel(profile.vehicle_type)}
            {profile.plate_number ? ` · ${profile.plate_number}` : ""}
          </Text>
        </View>
        {profile.kyc_status !== "verified" && (
          <StatusPill
            label={profile.kyc_status === "rejected" ? "KYC REJECTED" : "IN REVIEW"}
            tone={profile.kyc_status === "rejected" ? "danger" : "amber"}
          />
        )}
      </View>
      <RiderStatsRow profile={profile} />
      <View className="mt-5">
        <SlideToConfirm title="Slide to go online" onConfirm={onGoOnline} isLoading={busy} tone="dark" />
      </View>
      <Text className="mt-3 text-center font-body text-xs text-muted">
        Your location is shared with customers only while you’re online or on a job.
      </Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */

export function SearchingForTrips({ loading }: { loading?: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1));
  }, [p]);
  const ring = useAnimatedStyle(() => ({
    opacity: 1 - p.get(),
    transform: [{ scale: 0.6 + p.get() * 1.4 }],
  }));
  return (
    <View className="items-center py-8">
      <View className="h-20 w-20 items-center justify-center">
        <Animated.View
          style={[{ position: "absolute", width: 80, height: 80, borderRadius: 40, backgroundColor: palette.brand }, ring]}
        />
        <View className="h-12 w-12 items-center justify-center rounded-full bg-brand">
          {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name="radio" size={22} color="#fff" />}
        </View>
      </View>
      <Text className="mt-3 font-heading-extrabold text-[17px] text-ink">
        {loading ? "Loading your profile" : "Looking for requests"}
      </Text>
      {!loading && (
        <Text className="mt-1 text-center font-body text-sm text-muted">
          Stay near busy spots like the school gate and hostels.
        </Text>
      )}
    </View>
  );
}

/* ------------------------------------------------------------------ */

export function IncomingRequestCard({
  order,
  myPos,
  bidState,
  onBid,
  onSkip,
  compact,
}: {
  order: OrderRead;
  myPos: LatLng | null;
  bidState?: "sending" | "sent";
  onBid: () => void;
  onSkip: () => void;
  compact?: boolean;
}) {
  const service = serviceOf(order);
  const product = getProduct(order.product_id);
  const away = roadKm(distanceKm(myPos, pickupOf(order)));
  const trip = order.distance_km ?? roadKm(distanceKm(pickupOf(order), dropoffOf(order)));
  const amount = orderAmount(order);

  return (
    <Animated.View
      entering={FadeIn}
      style={{ borderColor: bidState === "sent" ? palette.brand : palette.line }}
      className="mb-3 rounded-[22px] border bg-surface p-4"
    >
      <View className="flex-row items-center">
        <View className="mr-3 h-11 w-16 items-center justify-center rounded-xl bg-canvas px-1">
          <VehicleSide art={orderArt(order)} />
        </View>
        <View className="flex-1">
          <View className="flex-row items-center">
            <Text className="font-heading-extrabold text-[15px] text-ink">
              {product?.title ?? (service === "courier" ? "Delivery" : "Ride")}
            </Text>
            <View className="ml-2">
              <StatusPill label={service === "courier" ? "COURIER" : "RIDE"} tone={service === "courier" ? "info" : "brand"} />
            </View>
          </View>
          <Text className="mt-0.5 font-body text-xs text-muted">
            {away != null ? `${formatKm(away)} away` : "Nearby"}
            {trip ? ` · ${formatKm(trip)} trip` : ""}
            {order.payment_method === "cash_on_delivery" ? " · Cash" : ""}
          </Text>
        </View>
        {amount > 0 && (
          <Text className="font-heading-extrabold text-[18px] text-ink">{formatNaira(amount)}</Text>
        )}
      </View>
      {!compact && (
        <View className="mt-3.5">
          <RouteTimeline
          pickup={{ label: "Pickup", address: order.pickup_address }}
          dropoff={{ label: "Drop-off", address: order.dropoff_address }}
          compact
        />
        </View>
      )}
      {order.package_note && service === "courier" && (
        <View className="mt-3 flex-row items-center rounded-xl bg-canvas px-3 py-2">
          <Ionicons name="cube-outline" size={15} color={palette.muted} />
          <Text className="ml-2 flex-1 font-body text-xs text-ink-2" numberOfLines={2}>
            {order.package_note}
          </Text>
        </View>
      )}
      <View className="mt-3.5 flex-row">
        {bidState === "sent" ? (
          <View className="h-12 flex-1 flex-row items-center justify-center rounded-[15px] bg-brand-soft">
            <Ionicons name="checkmark-circle" size={18} color={palette.brandDeep} />
            <Text className="ml-2 font-body-bold text-sm text-brand-deep">
              Offer sent. Waiting for the customer
            </Text>
          </View>
        ) : (
          <>
            <Button title="Skip" variant="outline" size="md" onPress={onSkip} className="mr-2.5 w-24" />
            <Button
              title="Send offer"
              size="md"
              icon="flash"
              isLoading={bidState === "sending"}
              onPress={onBid}
              className="flex-1"
            />
          </>
        )}
      </View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */

export function JobQueue({
  jobs,
  focusedId,
  onFocus,
}: {
  jobs: OrderRead[];
  focusedId: string;
  onFocus: (id: string) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-1 mb-3.5">
      {jobs.map((o, i) => {
        const active = o.id === focusedId;
        const onTrip = ON_TRIP_STATUSES.includes(o.status);
        return (
          <Pressable
            key={o.id}
            onPress={() => onFocus(o.id)}
            style={{ backgroundColor: active ? palette.ink : palette.canvas }}
            className="mx-1 flex-row items-center rounded-full px-3.5 py-2"
          >
            <Text
              style={{ color: active ? "#fff" : palette.ink }}
              className="font-body-bold text-[13px]"
            >
              {i + 1}. {onTrip ? "Drop-off" : "Pickup"}
            </Text>
            <Text
              style={{ color: active ? "rgba(255,255,255,0.7)" : palette.muted }}
              className="ml-1.5 max-w-[120px] font-body text-xs"
              numberOfLines={1}
            >
              {(onTrip ? o.dropoff_address : o.pickup_address).split(",")[0]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/* ------------------------------------------------------------------ */

export function JobCard({
  order,
  distanceKm: dist,
  etaMin,
  arrived,
  busyKey,
  onCall,
  onCallReceiver,
  onChat,
  onNavigate,
  onArrive,
  onStartRide,
  onEndRide,
  onEnterCode,
}: {
  order: OrderRead;
  myPos: LatLng | null;
  distanceKm?: number | null;
  etaMin?: number | null;
  arrived: boolean;
  busyKey: string | null;
  onCall: () => void;
  onCallReceiver: () => void;
  onChat: () => void;
  onNavigate: () => void;
  onArrive: () => void;
  onStartRide: () => void;
  onEndRide: () => void;
  onEnterCode: (kind: "pickup" | "dropoff") => void;
}) {
  const service = serviceOf(order);
  const isRide = service === "ride";
  const onTrip = ON_TRIP_STATUSES.includes(order.status);
  const atStop = dist != null && dist < 0.12;
  const customer = order.customer;
  const amount = orderAmount(order);
  const cash = order.payment_method === "cash_on_delivery" && order.payment_status !== "paid";

  const headline = onTrip
    ? isRide
      ? "Heading to destination"
      : "Delivering package"
    : arrived || atStop
      ? isRide
        ? "Waiting for passenger to board"
        : "At pickup"
      : "Heading to pickup";

  return (
    <View>
      <View className="flex-row items-start">
        <View className="flex-1">
          <Text className="font-body-bold text-xs uppercase tracking-wider text-brand">
            {isRide ? "Ride" : "Delivery"} · {formatEta(etaMin)}
          </Text>
          <Text className="mt-1 font-heading-extrabold text-[22px] text-ink">{headline}</Text>
          <Text className="mt-0.5 font-body text-sm text-muted" numberOfLines={1}>
            {formatKm(dist)} · {onTrip ? order.dropoff_address : order.pickup_address}
          </Text>
        </View>
        <Pressable
          onPress={onNavigate}
          accessibilityLabel="Open navigation"
          className="ml-3 h-12 w-12 items-center justify-center rounded-full bg-info"
        >
          <Ionicons name="navigate" size={22} color="#fff" />
        </Pressable>
      </View>

      {/* Customer */}
      <View className="mt-4 flex-row items-center rounded-[20px] bg-canvas p-3">
        <Avatar uri={customer?.image?.url} name={fullName(customer, "Customer")} size={44} />
        <View className="ml-3 flex-1">
          <Text className="font-heading-bold text-[15px] text-ink">{fullName(customer, "Customer")}</Text>
          <Text className="font-body text-xs text-muted">
            {isRide ? "Passenger" : "Sender"}
            {amount ? ` · ${formatNaira(amount)}` : ""}
            {cash ? " · collect cash" : order.payment_status === "paid" ? " · paid in app" : ""}
          </Text>
        </View>
        <Pressable onPress={onChat} accessibilityLabel="Message customer" className="mr-2 h-11 w-11 items-center justify-center rounded-full bg-surface">
          <Ionicons name="chatbubble-ellipses" size={19} color={palette.ink} />
        </Pressable>
        <Pressable onPress={onCall} accessibilityLabel="Call customer" className="h-11 w-11 items-center justify-center rounded-full bg-brand">
          <Ionicons name="call" size={19} color="#fff" />
        </Pressable>
      </View>

      {!isRide && onTrip && (
        <Pressable onPress={onCallReceiver} className="mt-2.5 flex-row items-center rounded-2xl border border-line px-3.5 py-3">
          <Ionicons name="person-circle-outline" size={20} color={palette.ink} />
          <Text className="ml-2 flex-1 font-body text-[13px] text-ink">
            Receiver: <Text className="font-body-bold">{order.recipient_name || order.recipient_phone}</Text>
          </Text>
          <Ionicons name="call-outline" size={17} color={palette.brand} />
        </Pressable>
      )}

      <View className="mt-4">
        <RouteTimeline
          pickup={{ label: "Pickup", address: order.pickup_address }}
          dropoff={{ label: "Drop-off", address: order.dropoff_address }}
          compact
        />
      </View>

      {cash && onTrip && (
        <View className="mt-4 flex-row items-center rounded-2xl bg-amber-soft px-3.5 py-3">
          <Ionicons name="cash-outline" size={18} color={palette.amber} />
          <Text className="ml-2 flex-1 font-body-semibold text-[13px] text-ink">
            Collect {formatNaira(amount)} cash {isRide ? "at the end of the trip" : "as agreed with the sender"}
          </Text>
        </View>
      )}

      {/* Primary action */}
      <View className="mt-5">
        {isRide ? (
          onTrip ? (
            <SlideToConfirm
              title="Slide to end trip"
              tone="dark"
              isLoading={busyKey === `end-${order.id}`}
              onConfirm={onEndRide}
            />
          ) : arrived || atStop ? (
            <SlideToConfirm
              title="Passenger on board. Start trip"
              isLoading={busyKey === `start-${order.id}`}
              onConfirm={onStartRide}
            />
          ) : (
            <Button
              title="I've arrived"
              icon="location"
              variant="dark"
              isLoading={busyKey === `arrive-${order.id}`}
              onPress={onArrive}
            />
          )
        ) : onTrip ? (
          <Button title="Enter drop-off code" icon="keypad" variant="dark" onPress={() => onEnterCode("dropoff")} />
        ) : (
          <Button title="Confirm pickup code" icon="keypad" onPress={() => onEnterCode("pickup")} />
        )}
        {!isRide && (
          <Text className="mt-2.5 text-center font-body text-xs text-muted">
            {onTrip
              ? "Ask the receiver for the 6-digit code we texted them."
              : "Ask the sender for the pickup code shown in their app."}
          </Text>
        )}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */

export function OtpSheet({
  visible,
  kind,
  loading,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  kind: "pickup" | "dropoff";
  loading: boolean;
  onClose: () => void;
  onSubmit: (code: string) => Promise<boolean>;
}) {
  return (
    <SheetModal
      visible={visible}
      onClose={onClose}
      title={kind === "pickup" ? "Pickup code" : "Drop-off code"}
      subtitle={
        kind === "pickup"
          ? "Enter the code from the sender’s app to confirm you have the package."
          : "Enter the code the receiver got by SMS or email to complete the delivery."
      }
    >
      {/* Body mounts fresh on each open, so the code field starts empty. */}
      {visible && <OtpBody kind={kind} loading={loading} onSubmit={onSubmit} />}
    </SheetModal>
  );
}

function OtpBody({
  kind,
  loading,
  onSubmit,
}: {
  kind: "pickup" | "dropoff";
  loading: boolean;
  onSubmit: (code: string) => Promise<boolean>;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);

  const submit = async (value = code) => {
    if (value.length < 6 || loading) return;
    const ok = await onSubmit(value);
    if (!ok) setError(true);
  };

  return (
    <View className="pb-2 pt-2">
      <OtpInput
        value={code}
        onChange={(v) => {
          setCode(v);
          setError(false);
        }}
        onComplete={submit}
        error={error}
        autoFocus
      />
      {error && (
        <Text className="mt-3 text-center font-body-semibold text-sm text-danger">
          That code didn’t work. Check it and try again.
        </Text>
      )}
      <Button
        title={kind === "pickup" ? "Confirm pickup" : "Complete delivery"}
        onPress={() => submit()}
        isLoading={loading}
        disabled={code.length < 6}
        className="mt-6"
      />
    </View>
  );
}
