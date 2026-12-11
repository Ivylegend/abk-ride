import Button from "@/components/ui/button";
import { Avatar, Stars } from "@/components/ui/primitives";
import { VehicleSide } from "@/components/vehicles/vehicle-art";
import { palette } from "@/constants/theme";
import type { OrderBid } from "@/lib/actions/orders.actions";
import { distanceKm, etaMinutes, formatEta, formatKm, LatLng, roadKm, toLatLng } from "@/lib/geo";
import { bidRider, bidRiderProfile, fullName } from "@/lib/order-helpers";
import { artForVehicleType, Product, vehicleLabel } from "@/lib/vehicles";
import { formatNaira } from "@/utils/formatting";
import React, { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const Ring = ({ delay }: { delay: number }) => {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(
      withDelay(
        delay,
        withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1, false),
      ),
    );
  }, [delay, p]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - p.get()),
    transform: [{ scale: 0.4 + p.get() * 1.2 }],
  }));
  return (
    <Animated.View
      style={[
        style,
        {
          position: "absolute",
          width: 120,
          height: 120,
          borderRadius: 60,
          backgroundColor: palette.brand,
        },
      ]}
    />
  );
};

const Radar = ({ product }: { product?: Product }) => (
  <View className="h-[120px] items-center justify-center">
    <Ring delay={0} />
    <Ring delay={730} />
    <Ring delay={1460} />
    <View className="h-[68px] w-[68px] items-center justify-center rounded-full border-4 border-white bg-ink px-2">
      {product && <VehicleSide art={product.art} />}
    </View>
  </View>
);

const BidCard = ({
  bid,
  pickup,
  onSelect,
  disabled,
  loading,
}: {
  bid: OrderBid;
  pickup: LatLng | null;
  onSelect: () => void;
  disabled: boolean;
  loading: boolean;
}) => {
  const account = bidRider(bid);
  const profile = bidRiderProfile(bid);
  const from = toLatLng(bid.bid_lat, bid.bid_lng);
  const awayKm = roadKm(distanceKm(from, pickup));
  const eta = bid.eta_minutes ?? etaMinutes(awayKm, 24);
  const rating = bid.avg_rating ?? profile?.avg_rating ?? 0;
  const vehicleType = bid.vehicle_type ?? profile?.vehicle_type;
  const vehicleDesc = [profile?.vehicle_color, profile?.vehicle_brand, profile?.vehicle_model]
    .filter(Boolean)
    .join(" ");

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(18)}
      layout={LinearTransition.springify()}
      className="mb-2.5 rounded-[22px] border border-line bg-surface p-3.5"
    >
      <View className="flex-row items-center">
        <Avatar uri={account?.image?.url} name={fullName(account)} size={48} />
        <View className="ml-3 flex-1">
          <Text numberOfLines={1} className="font-heading-extrabold text-[16px] text-ink">
            {fullName(account, "Nearby rider")}
          </Text>
          <View className="mt-0.5 flex-row items-center">
            <Stars value={rating} size={11} />
          </View>
          <Text numberOfLines={1} className="mt-0.5 font-body text-xs text-muted">
            {vehicleDesc || vehicleLabel(vehicleType)}
            {profile?.plate_number ? ` · ${profile.plate_number}` : ""}
          </Text>
        </View>
        <View className="h-10 w-[60px]">
          <VehicleSide art={artForVehicleType(vehicleType)} />
        </View>
      </View>
      <View className="mt-3 flex-row items-center">
        <View className="flex-1 flex-row items-center">
          <View className="mr-2 rounded-full bg-brand-soft px-2.5 py-1">
            <Text className="font-body-bold text-[11px] text-brand-deep">
              {eta != null ? `${formatEta(eta)} away` : "Nearby"}
            </Text>
          </View>
          {awayKm != null && (
            <Text className="font-body-semibold text-xs text-muted">{formatKm(awayKm)}</Text>
          )}
          {bid.amount != null && (
            <Text className="ml-2 font-heading-extrabold text-sm text-ink">
              {formatNaira(bid.amount)}
            </Text>
          )}
        </View>
        <Button
          title="Choose"
          size="sm"
          variant="dark"
          onPress={onSelect}
          disabled={disabled}
          isLoading={loading}
        />
      </View>
    </Animated.View>
  );
};

export const SearchingPanel = ({
  bids,
  product,
  isRide,
  pickup,
  onSelectBid,
  selectingBidId,
}: {
  bids: OrderBid[];
  product?: Product;
  isRide: boolean;
  pickup: LatLng | null;
  onSelectBid: (bidId: string) => void;
  selectingBidId: string | null;
}) => {
  const pending = bids.filter((b) => b.status !== "rejected");
  return (
    <View>
      {pending.length === 0 ? (
        <View className="items-center pb-2">
          <Radar product={product} />
          <Text className="mt-3 text-center font-heading-black text-[22px] text-ink">
            Finding {isRide ? "riders" : "couriers"} near you
          </Text>
          <Text className="mt-1 px-4 text-center font-body text-sm leading-5 text-muted">
            We’ve sent your request to nearby {product ? `${product.title.toLowerCase()} riders` : "riders"}. Offers
            show up here as soon as they come in.
          </Text>
        </View>
      ) : (
        <View>
          <View className="mb-3 flex-row items-end justify-between">
            <View className="flex-1">
              <Text className="font-heading-black text-[22px] text-ink">
                {pending.length} {pending.length === 1 ? "offer" : "offers"} received
              </Text>
              <Text className="mt-0.5 font-body text-xs text-muted">
                Pick one. We’ll stop taking offers once you choose.
              </Text>
            </View>
            <View className="flex-row items-center rounded-full bg-brand-soft px-2.5 py-1">
              <View className="mr-1.5 h-1.5 w-1.5 rounded-full bg-brand" />
              <Text className="font-body-bold text-[11px] text-brand-deep">Live</Text>
            </View>
          </View>
          {pending.map((bid) => (
            <BidCard
              key={bid.id}
              bid={bid}
              pickup={pickup}
              onSelect={() => onSelectBid(bid.id)}
              disabled={!!selectingBidId}
              loading={selectingBidId === bid.id}
            />
          ))}
        </View>
      )}
    </View>
  );
};
