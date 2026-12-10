import Input from "@/components/ui/input";
import { StatusPill } from "@/components/ui/primitives";
import RouteTimeline from "@/components/ui/route-timeline";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import type { PaymentMethod } from "@/lib/actions/orders.actions";
import { formatEta, formatKm } from "@/lib/geo";
import type { Quote } from "@/lib/pricing";
import { Product, ProductId, ServiceType } from "@/lib/vehicles";
import { RecentPlace, Receiver } from "@/store/use-booking-store";
import { formatNaira, greeting } from "@/utils/formatting";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

/* ================================================================== */
/* Service toggle                                                      */
/* ================================================================== */

export const ServiceToggle = ({
  value,
  onChange,
}: {
  value: ServiceType;
  onChange: (s: ServiceType) => void;
}) => (
  <View className="flex-row rounded-[18px] bg-canvas p-1">
    {(
      [
        { id: "ride", label: "Ride", icon: "car-sport" },
        { id: "courier", label: "Send a package", icon: "cube" },
      ] as const
    ).map((opt) => {
      const active = value === opt.id;
      return (
        <Pressable
          key={opt.id}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onChange(opt.id);
          }}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          className={`h-11 flex-1 flex-row items-center justify-center rounded-[14px] ${
            active ? "bg-ink" : ""
          }`}
        >
          <Ionicons name={opt.icon} size={16} color={active ? "#FFFFFF" : palette.muted} />
          <Text
            className={`ml-2 font-body-bold text-[14px] ${active ? "text-white" : "text-muted"}`}
          >
            {opt.label}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

/* ================================================================== */
/* IDLE — where to?                                                    */
/* ================================================================== */

export const WhereToPanel = ({
  firstName,
  serviceType,
  onServiceChange,
  onSearch,
  recents,
  onRecent,
  pickupAddress,
}: {
  firstName?: string;
  serviceType: ServiceType;
  onServiceChange: (s: ServiceType) => void;
  onSearch: () => void;
  recents: RecentPlace[];
  onRecent: (p: RecentPlace) => void;
  pickupAddress?: string;
}) => (
  <View>
    <Text className="font-body-semibold text-[13px] text-muted">
      {greeting()}
      {firstName ? `, ${firstName}` : ""}
    </Text>
    <Text className="mb-4 mt-0.5 font-heading-black text-[26px] leading-[32px] text-ink">
      {serviceType === "ride" ? "Where are you headed?" : "What are we delivering?"}
    </Text>

    <ServiceToggle value={serviceType} onChange={onServiceChange} />

    <Pressable
      onPress={onSearch}
      accessibilityRole="search"
      className="mt-4 h-[60px] flex-row items-center rounded-[20px] bg-ink px-5"
      style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
    >
      <Ionicons name="search" size={20} color={palette.lime} />
      <Text className="ml-3 flex-1 font-body-bold text-[16px] text-white">
        {serviceType === "ride" ? "Where to?" : "Enter delivery address"}
      </Text>
      <View className="flex-row items-center rounded-full bg-ink-3 px-3 py-1.5">
        <Ionicons name="time-outline" size={14} color="#FFFFFF" />
        <Text className="ml-1 font-body-bold text-xs text-white">Now</Text>
      </View>
    </Pressable>

    {!!pickupAddress && (
      <View className="mt-3 flex-row items-center px-1">
        <View className="mr-2 h-2 w-2 rounded-full bg-brand" />
        <Text numberOfLines={1} className="flex-1 font-body-medium text-xs text-muted">
          Pickup: {pickupAddress}
        </Text>
      </View>
    )}

    {recents.length > 0 && (
      <View className="mt-4">
        {recents.slice(0, 3).map((p) => (
          <Pressable
            key={p.id}
            onPress={() => onRecent(p)}
            className="flex-row items-center border-b border-line py-3"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-canvas">
              <Ionicons name="time-outline" size={18} color={palette.ink} />
            </View>
            <View className="flex-1">
              <Text numberOfLines={1} className="font-body-semibold text-[15px] text-ink">
                {p.title}
              </Text>
              {!!p.subtitle && (
                <Text numberOfLines={1} className="font-body text-xs text-muted">
                  {p.subtitle}
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={16} color={palette.subtle} />
          </Pressable>
        ))}
      </View>
    )}

    {recents.length === 0 && (
      <View className="mt-4 flex-row items-center rounded-[20px] bg-brand-soft p-4">
        <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-brand">
          <Ionicons name={serviceType === "ride" ? "school" : "cube"} size={20} color="#FFFFFF" />
        </View>
        <View className="flex-1">
          <Text className="font-body-bold text-sm text-brand-ink">
            {serviceType === "ride" ? "Rides around campus" : "Same-day campus delivery"}
          </Text>
          <Text className="mt-0.5 font-body text-xs leading-[18px] text-brand-deep">
            {serviceType === "ride"
              ? "Bikes, kekes and cars. Compare offers from nearby riders."
              : "Riders confirm pickup and drop-off with secure codes."}
          </Text>
        </View>
      </View>
    )}
  </View>
);

/* ================================================================== */
/* OPTIONS — choose vehicle (+ receiver for courier)                   */
/* ================================================================== */

export const RouteSummary = ({
  pickup,
  dropoff,
  distanceKm,
  durationMin,
  onEdit,
}: {
  pickup?: string;
  dropoff?: string;
  distanceKm: number | null;
  durationMin: number | null;
  onEdit: (field: "pickup" | "dropoff") => void;
}) => (
  <View className="rounded-[22px] border border-line px-3.5 py-1">
    <RouteTimeline
      compact
      pickup={{ label: "Pickup", address: pickup, placeholder: "Set pickup", onPress: () => onEdit("pickup") }}
      dropoff={{
        label: "Destination",
        address: dropoff,
        placeholder: "Set destination",
        onPress: () => onEdit("dropoff"),
      }}
    />
    <View className="mb-2 mt-1 flex-row items-center border-t border-line pt-2.5">
      <Ionicons name="navigate-outline" size={14} color={palette.muted} />
      <Text className="ml-1.5 font-body-bold text-xs text-ink">{formatKm(distanceKm)}</Text>
      <View className="mx-2.5 h-1 w-1 rounded-full bg-line-strong" />
      <Ionicons name="time-outline" size={14} color={palette.muted} />
      <Text className="ml-1.5 font-body-bold text-xs text-ink">~{formatEta(durationMin)} trip</Text>
    </View>
  </View>
);

export const ProductCard = ({
  product,
  quote,
  selected,
  onPress,
  loading,
}: {
  product: Product;
  quote: Quote;
  selected: boolean;
  onPress: () => void;
  loading?: boolean;
}) => (
  <Pressable
    onPress={() => {
      Haptics.selectionAsync().catch(() => {});
      onPress();
    }}
    accessibilityRole="radio"
    accessibilityState={{ selected }}
    accessibilityLabel={`${product.title}, ${formatNaira(quote.amount)}`}
    style={{
      borderWidth: selected ? 2 : 1,
      borderColor: selected ? palette.ink : palette.line,
      backgroundColor: selected ? "#FAFCFB" : palette.surface,
    }}
    className="mb-2.5 flex-row items-center rounded-[20px] px-3 py-3"
  >
    <View className="mr-3 h-[52px] w-[78px] items-center justify-center rounded-[14px] bg-canvas px-1">
      <VehicleSide art={product.art} />
    </View>
    <View className="flex-1">
      <View className="flex-row items-center">
        <Text className="font-heading-extrabold text-[16px] text-ink">{product.title}</Text>
        <View className="ml-2 flex-row items-center">
          <Ionicons
            name={product.service === "ride" ? "person" : "cube-outline"}
            size={11}
            color={palette.muted}
          />
          <Text className="ml-0.5 font-body-semibold text-[11px] text-muted">
            {product.capacity}
          </Text>
        </View>
      </View>
      <Text numberOfLines={1} className="mt-0.5 font-body text-xs text-muted">
        {product.tagline}
      </Text>
      {quote.etaMin != null && (
        <Text className="mt-0.5 font-body-semibold text-[11px] text-brand-deep">
          {formatEta(quote.etaMin)} trip
        </Text>
      )}
    </View>
    <View className="items-end">
      {loading ? (
        <ActivityIndicator size="small" color={palette.muted} />
      ) : (
        <>
          <Text className="font-heading-extrabold text-[16px] text-ink">
            {formatNaira(quote.amount)}
          </Text>
          <Text className="font-body-medium text-[10px] text-subtle">
            {quote.estimated ? "est. average" : "avg. fare"}
          </Text>
        </>
      )}
    </View>
  </Pressable>
);

export const ReceiverForm = ({
  receiver,
  onChange,
}: {
  receiver: Receiver;
  onChange: (r: Partial<Receiver>) => void;
}) => (
  <View className="mt-3">
    <View className="mb-3 flex-row items-center">
      <Text className="flex-1 font-heading-extrabold text-[17px] text-ink">Receiver details</Text>
      <StatusPill label="Required" tone="neutral" />
    </View>
    <Text className="-mt-1 mb-3 font-body text-xs leading-[18px] text-muted">
      We’ll send the receiver a drop-off code. The rider needs it to complete the delivery.
    </Text>
    <Input
      icon="person-outline"
      placeholder="Receiver's full name"
      value={receiver.name}
      onChangeText={(name) => onChange({ name })}
      autoCapitalize="words"
      containerClassName="mb-2.5"
    />
    <Input
      icon="call-outline"
      placeholder="Receiver's phone number"
      keyboardType="phone-pad"
      value={receiver.phone}
      onChangeText={(phone) => onChange({ phone })}
      containerClassName="mb-2.5"
    />
    <Input
      icon="mail-outline"
      placeholder="Receiver's email (for the code)"
      keyboardType="email-address"
      value={receiver.email}
      onChangeText={(email) => onChange({ email })}
      containerClassName="mb-2.5"
    />
    <Input
      icon="document-text-outline"
      placeholder="What's in the package? (optional)"
      value={receiver.note}
      onChangeText={(note) => onChange({ note })}
      autoCapitalize="sentences"
      containerClassName="mb-1"
    />
  </View>
);

export const isReceiverValid = (r: Receiver) =>
  r.name.trim().length > 1 &&
  r.phone.replace(/\D/g, "").length >= 10 &&
  /^\S+@\S+\.\S+$/.test(r.email.trim());

/* ================================================================== */
/* PAYMENT                                                             */
/* ================================================================== */

const METHODS: {
  id: PaymentMethod;
  title: string;
  subtitle: (ride: boolean) => string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    id: "cash_on_delivery",
    title: "Cash",
    subtitle: (ride) => (ride ? "Pay your rider at the end of the trip" : "Pay the rider on delivery"),
    icon: "cash-outline",
  },
  {
    id: "paystack",
    title: "Card / Transfer",
    subtitle: () => "Pay in-app with Paystack once you pick a rider",
    icon: "card-outline",
  },
];

export const PaymentPanel = ({
  isRide,
  method,
  onSelect,
  product,
  quote,
}: {
  isRide: boolean;
  method: PaymentMethod | null;
  onSelect: (m: PaymentMethod) => void;
  product?: Product;
  quote?: Quote;
}) => (
  <View>
    <Text className="font-heading-black text-[24px] text-ink">How will you pay?</Text>
    <Text className="mb-4 mt-1 font-body text-sm text-muted">
      Choose now so riders know before they bid.
    </Text>
    {METHODS.map((m) => {
      const active = method === m.id;
      return (
        <Pressable
          key={m.id}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onSelect(m.id);
          }}
          accessibilityRole="radio"
          accessibilityState={{ selected: active }}
          style={{
            borderWidth: active ? 2 : 1,
            borderColor: active ? palette.ink : palette.line,
          }}
          className="mb-2.5 flex-row items-center rounded-[20px] bg-surface p-4"
        >
          <View
            className={`mr-3.5 h-11 w-11 items-center justify-center rounded-[14px] ${
              active ? "bg-ink" : "bg-canvas"
            }`}
          >
            <Ionicons name={m.icon} size={20} color={active ? palette.lime : palette.ink} />
          </View>
          <View className="flex-1">
            <Text className="font-body-bold text-[15px] text-ink">{m.title}</Text>
            <Text className="mt-0.5 font-body text-xs text-muted">{m.subtitle(isRide)}</Text>
          </View>
          <View
            className={`h-5 w-5 items-center justify-center rounded-full border-2 ${
              active ? "border-ink" : "border-line-strong"
            }`}
          >
            {active && <View className="h-2.5 w-2.5 rounded-full bg-ink" />}
          </View>
        </Pressable>
      );
    })}

    {product && quote && (
      <View className="mt-2 flex-row items-center rounded-[20px] bg-canvas p-4">
        <View className="mr-3 h-10 w-[60px]">
          <VehicleSide art={product.art} />
        </View>
        <View className="flex-1">
          <Text className="font-body-bold text-sm text-ink">{product.title}</Text>
          <Text className="font-body text-xs text-muted">
            Riders may offer slightly different prices
          </Text>
        </View>
        <Text className="font-heading-extrabold text-lg text-ink">{formatNaira(quote.amount)}</Text>
      </View>
    )}
  </View>
);

export type { ProductId };
