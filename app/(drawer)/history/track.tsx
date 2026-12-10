import AppMap, { AppMapHandle } from "@/components/AppMap";
import { TripPanel, TripPhase } from "@/components/customer/trip-panel";
import MapSheet from "@/components/home/map-sheet";
import MapTopBar from "@/components/home/map-top-bar";
import type { MapVehicle } from "@/components/map/markers";
import { palette } from "@/constants/theme";
import { useRoute } from "@/hooks/use-route";
import { cancelOrder, getOrderById, isActiveStatus, ON_TRIP_STATUSES } from "@/lib/actions/orders.actions";
import { getErrorMessage } from "@/lib/client";
import { distanceKm, toLatLng } from "@/lib/geo";
import { dropoffOf, fullName, orderArt, pickupOf, riderAccount, riderProfile } from "@/lib/order-helpers";
import { getProduct } from "@/lib/vehicles";
import { useRealtime } from "@/providers/RealtimeProvider";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Share, View } from "react-native";

const ARRIVED_KM = 0.08;

/** Full-screen live tracking for an order (opened from Activity). */
export default function TrackOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { riderLocations, trackOrder, untrackOrder, orders: liveOrders } = useRealtime();
  const mapRef = useRef<AppMapHandle>(null);
  const [sheetHeight, setSheetHeight] = useState(320);
  const [cancelling, setCancelling] = useState(false);

  const { data: fetched } = useQuery({
    queryKey: ["order", id],
    queryFn: () => getOrderById(id!),
    enabled: !!id,
    refetchInterval: 10000,
  });
  const order = useMemo(() => {
    const live = liveOrders.find((o) => o.id === id);
    if (!fetched) return live;
    if (!live) return fetched;
    return new Date(live.updated_at) >= new Date(fetched.updated_at) ? { ...fetched, ...live } : fetched;
  }, [fetched, liveOrders, id]);

  useEffect(() => {
    if (!id) return;
    trackOrder(id);
    return () => untrackOrder(id);
  }, [id, trackOrder, untrackOrder]);

  useEffect(() => {
    if (order && !isActiveStatus(order.status)) router.replace(`/history/${order.id}`);
  }, [order?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickup = order ? pickupOf(order) : null;
  const dropoff = order ? dropoffOf(order) : null;
  const live = order ? riderLocations[order.id] : undefined;
  const prof = order ? riderProfile(order.rider) : null;
  const riderPos = toLatLng(live?.current_lat, live?.current_lng) ?? toLatLng(prof?.current_lat, prof?.current_lng);
  const onTrip = !!order && ON_TRIP_STATUSES.includes(order.status);
  const toPickup = distanceKm(riderPos, pickup);
  const phase: TripPhase = onTrip ? "on_trip" : toPickup != null && toPickup < ARRIVED_KM ? "arrived" : "approaching";
  const speed = getProduct(order?.product_id)?.speedKmh;
  const leg = useRoute(riderPos, onTrip ? dropoff : pickup, speed);

  if (!order) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={palette.brand} />
      </View>
    );
  }

  const vehicles: MapVehicle[] = riderPos
    ? [{ id: "rider", coordinate: riderPos, heading: live?.heading, art: orderArt(order), active: true, title: fullName(riderAccount(order.rider), "Rider") }]
    : [];

  const cancel = () =>
    Alert.alert("Cancel this order?", "Your rider will be notified.", [
      { text: "Keep it", style: "cancel" },
      {
        text: "Cancel order",
        style: "destructive",
        onPress: async () => {
          setCancelling(true);
          try {
            await cancelOrder(order.id);
            queryClient.invalidateQueries({ queryKey: ["orders"] });
            router.back();
          } catch (e) {
            Alert.alert("Couldn't cancel", getErrorMessage(e));
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);

  return (
    <View className="flex-1 bg-canvas">
      <AppMap
        ref={mapRef}
        pickup={pickup ? { coordinate: pickup, label: onTrip ? undefined : "Pickup" } : null}
        dropoff={dropoff ? { coordinate: dropoff, label: onTrip && leg.durationMin ? `${leg.durationMin} min` : undefined } : null}
        vehicles={vehicles}
        route={leg.isRoad && onTrip ? leg.coordinates : undefined}
        approach={!onTrip || !leg.isRoad ? leg.coordinates : undefined}
        followVehicleId={riderPos ? "rider" : null}
        fitKey={`${order.status}-${phase}-${Math.round(sheetHeight / 40)}`}
        edgePadding={{ bottom: sheetHeight + 30, top: 130 }}
      />
      <MapTopBar
        onBack={() => router.back()}
        onRecenter={() => mapRef.current?.fitAll()}
        onShare={() =>
          Share.share({ message: `Track my ABK ${onTrip ? "trip" : "order"} to ${order.dropoff_address}.` }).catch(() => {})
        }
        sheetHeight={sheetHeight}
      />
      <MapSheet onHeightChange={setSheetHeight}>
        <TripPanel
          order={order}
          phase={phase}
          distanceKm={leg.distanceKm}
          etaMin={leg.durationMin}
          onChat={() => router.push(`/chat/${order.id}`)}
          onCancel={cancel}
          cancelling={cancelling}
          onPay={
            order.payment_method === "paystack" && order.payment_status !== "paid" && order.paystack_authorization_url
              ? () => WebBrowser.openBrowserAsync(order.paystack_authorization_url!)
              : undefined
          }
        />
      </MapSheet>
    </View>
  );
}
