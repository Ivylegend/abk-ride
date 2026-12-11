import AppMap, { AppMapHandle, MapVehicle } from "@/components/AppMap";
import {
  isReceiverValid,
  PaymentPanel,
  ProductCard,
  ReceiverForm,
  RouteSummary,
  WhereToPanel,
} from "@/components/customer/booking-panels";
import PlaceSearch from "@/components/customer/place-search";
import RatingSheet from "@/components/customer/rating-sheet";
import { SearchingPanel } from "@/components/customer/searching-panel";
import { TripPanel, TripPhase } from "@/components/customer/trip-panel";
import MapSheet from "@/components/home/map-sheet";
import MapTopBar from "@/components/home/map-top-bar";
import Button from "@/components/ui/button";
import { useCurrentLocation } from "@/hooks/use-current-location";
import { useRoute } from "@/hooks/use-route";
import {
  acceptAndActivateOrderBid,
  cancelOrder,
  createOrder,
  getOrderById,
  isActiveStatus,
  listOrderBids,
  ON_TRIP_STATUSES,
  OrderBid,
  OrderRead,
  previewDeliveryPrice,
} from "@/lib/actions/orders.actions";
import { getErrorMessage } from "@/lib/client";
import { distanceKm, toLatLng } from "@/lib/geo";
import { dropoffOf, fullName, orderArt, pickupOf, riderAccount, riderProfile } from "@/lib/order-helpers";
import { quoteFor } from "@/lib/pricing";
import { artForVehicleType, getProduct, productsFor } from "@/lib/vehicles";
import { useRealtime } from "@/providers/RealtimeProvider";
import { useAuthStore } from "@/store/auth-store";
import { useBookingStore } from "@/store/use-booking-store";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Share, Text, View } from "react-native";

const ARRIVED_KM = 0.08;
const NO_BID_PROMPT_MS = 3 * 60 * 1000;

export default function CustomerHome() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const mapRef = useRef<AppMapHandle>(null);
  const { user } = useAuthStore();
  const { coords: myLocation } = useCurrentLocation();
  const { orders: liveOrders, jobBids, riderLocations, trackOrder, untrackOrder } = useRealtime();

  const b = useBookingStore();
  const {
    serviceType,
    step,
    pickup,
    dropoff,
    productId,
    paymentMethod,
    receiver,
    activeOrderId,
    activeOrder,
  } = b;
  const isRide = serviceType === "ride";

  const [searchOpen, setSearchOpen] = useState<null | "pickup" | "dropoff">(null);
  const [sheetHeight, setSheetHeight] = useState(320);
  const [busy, setBusy] = useState<null | "create" | "cancel" | string>(null);
  const [collapseSignal, setCollapseSignal] = useState(0);

  /* ---------------------------------------------------------------- */
  /* Default pickup = current location                                */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    if (!myLocation || pickup || step !== "IDLE") return;
    let cancelled = false;
    (async () => {
      const [geo] = await Location.reverseGeocodeAsync(myLocation).catch(() => []);
      if (cancelled || useBookingStore.getState().pickup) return;
      const address = geo
        ? [geo.name || geo.street, geo.district || geo.city].filter(Boolean).join(", ")
        : "";
      b.setPickup({ address: address || "Current location", coordinate: myLocation });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myLocation?.latitude, myLocation?.longitude]);

  /* ---------------------------------------------------------------- */
  /* Resume an in-flight order after app restart                      */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    if (!activeOrderId || activeOrder) return;
    getOrderById(activeOrderId)
      .then((o) => {
        if (!isActiveStatus(o.status)) {
          b.reset();
          return;
        }
        b.setActiveOrder(o);
        b.setStep(o.status === "searching" ? "SEARCHING" : "TRIP");
      })
      .catch(() => b.reset());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOrderId]);

  /* ---------------------------------------------------------------- */
  /* Route + pricing                                                  */
  /* ---------------------------------------------------------------- */
  const product = getProduct(productId);
  const plannedRoute = useRoute(pickup?.coordinate, dropoff?.coordinate, product?.speedKmh);

  const previewEnabled = !!pickup && !!dropoff && (step === "OPTIONS" || step === "PAYMENT");
  const { data: preview, isFetching: previewLoading } = useQuery({
    queryKey: [
      "preview",
      serviceType,
      pickup?.coordinate.latitude,
      pickup?.coordinate.longitude,
      dropoff?.coordinate.latitude,
      dropoff?.coordinate.longitude,
    ],
    queryFn: () =>
      previewDeliveryPrice({
        service_type: serviceType,
        pickup: {
          address: pickup!.address,
          lat: pickup!.coordinate.latitude,
          lng: pickup!.coordinate.longitude,
        },
        dropoff: {
          address: dropoff!.address,
          lat: dropoff!.coordinate.latitude,
          lng: dropoff!.coordinate.longitude,
        },
      }),
    enabled: previewEnabled,
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });

  const tripKm = preview?.distance_km ?? plannedRoute.distanceKm;
  const products = productsFor(serviceType);
  const quotes = useMemo(
    () =>
      Object.fromEntries(
        products.map((p) => [p.id, quoteFor(p, preview, tripKm, plannedRoute.durationMin)]),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [preview, tripKm, plannedRoute.durationMin, serviceType],
  );

  // Both stops chosen → move on to options.
  useEffect(() => {
    if (step === "IDLE" && pickup && dropoff && !searchOpen) b.setStep("OPTIONS");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup, dropoff, searchOpen]);

  /* ---------------------------------------------------------------- */
  /* Live order state                                                 */
  /* ---------------------------------------------------------------- */
  const { data: polledOrder } = useQuery({
    queryKey: ["order", activeOrderId],
    queryFn: () => getOrderById(activeOrderId!),
    enabled: !!activeOrderId && (step === "SEARCHING" || step === "TRIP"),
    refetchInterval: 10000,
  });

  const order: OrderRead | null = useMemo(() => {
    const live = liveOrders.find((o) => o.id === activeOrderId);
    const candidates = [activeOrder, polledOrder, live].filter(Boolean) as OrderRead[];
    if (!candidates.length) return null;
    return candidates.sort(
      (x, y) => new Date(y.updated_at).getTime() - new Date(x.updated_at).getTime(),
    )[0];
  }, [liveOrders, activeOrderId, activeOrder, polledOrder]);

  // React to status changes.
  useEffect(() => {
    if (!order) return;
    if (order.status === "cancelled") {
      untrackOrder(order.id);
      b.reset();
      Alert.alert(
        isRide ? "Ride cancelled" : "Delivery cancelled",
        "This request was cancelled. You can book again any time.",
      );
      return;
    }
    if (order.status === "delivered") {
      untrackOrder(order.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      b.setRatingOrderId(order.id);
      b.reset();
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      return;
    }
    if (order.rider && step === "SEARCHING") b.setStep("TRIP");
    if (order.rider) trackOrder(order.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.status, order?.rider?.id]);

  /* ---------------------------------------------------------------- */
  /* Bids                                                             */
  /* ---------------------------------------------------------------- */
  const { data: polledBids = [] } = useQuery({
    queryKey: ["bids", activeOrderId],
    queryFn: () => listOrderBids(activeOrderId!),
    enabled: !!activeOrderId && step === "SEARCHING",
    refetchInterval: 6000,
  });

  const bids: OrderBid[] = useMemo(() => {
    const map = new Map<string, OrderBid>();
    polledBids.forEach((bid) => map.set(bid.id, bid));
    jobBids
      .filter((bid) => bid.order_id === activeOrderId)
      .forEach((bid) => map.set(bid.id, { ...map.get(bid.id), ...(bid as any) }));
    return [...map.values()].sort(
      (x, y) => new Date(x.created_at).getTime() - new Date(y.created_at).getTime(),
    );
  }, [polledBids, jobBids, activeOrderId]);


  /* ---------------------------------------------------------------- */
  /* Actions                                                          */
  /* ---------------------------------------------------------------- */
  const startSearch = async () => {
    if (!pickup || !dropoff || !paymentMethod || !product) return;
    try {
      setBusy("create");
      const created = await createOrder({
        pickup: {
          address: pickup.address,
          lat: pickup.coordinate.latitude,
          lng: pickup.coordinate.longitude,
        },
        dropoff: {
          address: dropoff.address,
          lat: dropoff.coordinate.latitude,
          lng: dropoff.coordinate.longitude,
        },
        receiver: isRide
          ? {
              recipient_name: fullName(user),
              recipient_phone: user?.phone_number || "",
              recipient_email: user?.email || "",
            }
          : {
              recipient_name: receiver.name.trim(),
              recipient_phone: receiver.phone.trim(),
              recipient_email: receiver.email.trim(),
            },
        service_type: serviceType,
        product_id: product.id,
        vehicle_type: product.vehicleType,
        payment_method: paymentMethod,
        package_note: isRide ? undefined : receiver.note.trim() || undefined,
      });
      b.setActiveOrder(created);
      b.setStep("SEARCHING");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    } catch (e) {
      Alert.alert("Couldn't place request", getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const selectBid = async (bidId: string) => {
    if (!order || !paymentMethod) {
      b.setStep("PAYMENT");
      return;
    }
    try {
      setBusy(bidId);
      const updated = await acceptAndActivateOrderBid(order.id, bidId, {
        payment_method: paymentMethod,
      });
      b.setActiveOrder(updated);
      b.setStep("TRIP");
      trackOrder(updated.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      if (paymentMethod === "paystack" && updated.paystack_authorization_url) {
        await WebBrowser.openBrowserAsync(updated.paystack_authorization_url);
        queryClient.invalidateQueries({ queryKey: ["order", updated.id] });
      }
    } catch (e) {
      Alert.alert("Couldn't confirm rider", getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const handleCancel = useCallback(
    async (skipConfirm = false) => {
      const doCancel = async () => {
        if (!activeOrderId) {
          b.reset();
          return;
        }
        try {
          setBusy("cancel");
          await cancelOrder(activeOrderId);
          untrackOrder(activeOrderId);
          b.reset();
          queryClient.invalidateQueries({ queryKey: ["orders"] });
        } catch (e) {
          Alert.alert("Couldn't cancel", getErrorMessage(e));
        } finally {
          setBusy(null);
        }
      };
      if (skipConfirm) return doCancel();
      Alert.alert(
        isRide ? "Cancel this ride?" : "Cancel this delivery?",
        "Your rider will be notified.",
        [
          { text: "Keep it", style: "cancel" },
          { text: "Cancel", style: "destructive", onPress: doCancel },
        ],
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeOrderId, isRide],
  );

  // Long wait with no offers → let the customer decide (don't silently cancel).
  useEffect(() => {
    if (step !== "SEARCHING" || bids.length > 0) return;
    const t = setTimeout(() => {
      Alert.alert(
        "Still looking",
        `No ${isRide ? "riders" : "couriers"} have responded yet. Keep waiting or cancel?`,
        [
          { text: "Cancel request", style: "destructive", onPress: () => handleCancel(true) },
          { text: "Keep waiting", style: "cancel" },
        ],
      );
    }, NO_BID_PROMPT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, bids.length]);

  const goBack = () => {
    if (step === "PAYMENT") b.setStep("OPTIONS");
    else if (step === "OPTIONS") {
      b.setDropoff(null);
      b.setStep("IDLE");
    }
  };

  /* ---------------------------------------------------------------- */
  /* Live tracking geometry                                           */
  /* ---------------------------------------------------------------- */
  const orderPickup = order ? pickupOf(order) : null;
  const orderDropoff = order ? dropoffOf(order) : null;
  const live = order ? riderLocations[order.id] : undefined;
  const profile = order ? riderProfile(order.rider) : null;
  const riderPos =
    toLatLng(live?.current_lat, live?.current_lng) ??
    toLatLng(profile?.current_lat, profile?.current_lng);
  const riderHeading = live?.heading ?? null;

  const onTrip = !!order && ON_TRIP_STATUSES.includes(order.status);
  const toPickupKm = distanceKm(riderPos, orderPickup);
  const phase: TripPhase = onTrip
    ? "on_trip"
    : order?.status === "accepted" || (toPickupKm != null && toPickupKm < ARRIVED_KM)
      ? "arrived"
      : "approaching";

  const approachRoute = useRoute(
    step === "TRIP" && !onTrip ? riderPos : null,
    orderPickup,
    product?.speedKmh,
  );
  const tripRoute = useRoute(step === "TRIP" && onTrip ? riderPos : null, orderDropoff, product?.speedKmh);
  const activeLeg = onTrip ? tripRoute : approachRoute;

  /* ---------------------------------------------------------------- */
  /* Map                                                              */
  /* ---------------------------------------------------------------- */
  const vehicles: MapVehicle[] = [];
  if (step === "TRIP" && order && riderPos) {
    vehicles.push({
      id: `rider-${order.id}`,
      coordinate: riderPos,
      heading: riderHeading,
      art: orderArt(order),
      title: fullName(riderAccount(order.rider), "Your rider"),
      active: true,
    });
  }
  if (step === "SEARCHING") {
    bids.forEach((bid) => {
      const c = toLatLng(bid.bid_lat, bid.bid_lng);
      if (c)
        vehicles.push({
          id: `bid-${bid.id}`,
          coordinate: c,
          art: artForVehicleType(bid.vehicle_type ?? (bid.rider as any)?.vehicle_type ?? product?.vehicleType),
        });
    });
  }

  const showPlanned = step === "OPTIONS" || step === "PAYMENT" || step === "SEARCHING";
  const mapPickup =
    step === "TRIP" && orderPickup
      ? { coordinate: orderPickup, label: onTrip ? undefined : "Pickup" }
      : pickup && step !== "IDLE"
        ? { coordinate: pickup.coordinate, label: "Pickup" }
        : null;
  const mapDropoff =
    step === "TRIP" && orderDropoff
      ? { coordinate: orderDropoff, label: onTrip ? `${activeLeg.durationMin ?? "—"} min` : undefined }
      : dropoff && step !== "IDLE"
        ? {
            coordinate: dropoff.coordinate,
            label: plannedRoute.durationMin ? `${plannedRoute.durationMin} min` : undefined,
          }
        : null;

  const fitKey = [
    step,
    phase,
    pickup?.coordinate.latitude,
    dropoff?.coordinate.latitude,
    order?.status,
    plannedRoute.isRoad,
    Math.round(sheetHeight / 40),
  ].join("|");

  /* ---------------------------------------------------------------- */
  /* Sheet content per step                                           */
  /* ---------------------------------------------------------------- */
  const receiverOk = isRide || isReceiverValid(receiver);
  let content: React.ReactNode = null;
  let footer: React.ReactNode = null;

  if (step === "IDLE") {
    content = (
      <WhereToPanel
        firstName={user?.first_name}
        serviceType={serviceType}
        onServiceChange={b.setServiceType}
        onSearch={() => setSearchOpen("dropoff")}
        recents={b.recentPlaces}
        onRecent={(p) => b.setDropoff({ address: p.address, coordinate: p.coordinate })}
        pickupAddress={pickup?.address}
      />
    );
  } else if (step === "OPTIONS") {
    content = (
      <View>
        <RouteSummary
          pickup={pickup?.address}
          dropoff={dropoff?.address}
          distanceKm={tripKm}
          durationMin={plannedRoute.durationMin}
          onEdit={(f) => setSearchOpen(f)}
        />
        <Text className="mb-3 mt-5 font-heading-extrabold text-[17px] text-ink">
          {isRide ? "Choose a ride" : "Choose a courier"}
        </Text>
        {products.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            quote={quotes[p.id]}
            selected={p.id === productId}
            onPress={() => b.setProductId(p.id)}
            loading={previewLoading && !preview}
          />
        ))}
        {!isRide && <ReceiverForm receiver={receiver} onChange={b.setReceiver} />}
      </View>
    );
    footer = (
      <Button
        title={
          !receiverOk
            ? "Add receiver details"
            : `Continue with ${product?.title ?? "ride"}`
        }
        variant="dark"
        iconRight="arrow-forward"
        disabled={!receiverOk || !product}
        onPress={() => b.setStep("PAYMENT")}
      />
    );
  } else if (step === "PAYMENT") {
    content = (
      <PaymentPanel
        isRide={isRide}
        method={paymentMethod}
        onSelect={b.setPaymentMethod}
        product={product}
        quote={product ? quotes[product.id] : undefined}
      />
    );
    footer = (
      <Button
        title={paymentMethod ? `Find ${isRide ? "a rider" : "a courier"}` : "Choose a payment method"}
        variant="primary"
        icon="flash"
        disabled={!paymentMethod}
        isLoading={busy === "create"}
        onPress={startSearch}
      />
    );
  } else if (step === "SEARCHING") {
    content = (
      <SearchingPanel
        bids={bids}
        product={product ?? getProduct(order?.product_id)}
        isRide={isRide}
        pickup={pickup?.coordinate ?? orderPickup}
        onSelectBid={selectBid}
        selectingBidId={busy && busy !== "create" && busy !== "cancel" ? busy : null}
      />
    );
    footer = (
      <Button
        title="Cancel request"
        variant="outline"
        size="md"
        isLoading={busy === "cancel"}
        onPress={() => handleCancel()}
      />
    );
  } else if (step === "TRIP" && order) {
    content = (
      <TripPanel
        order={order}
        phase={phase}
        distanceKm={activeLeg.distanceKm}
        etaMin={activeLeg.durationMin}
        onChat={() => router.push({ pathname: "/chat/[orderId]", params: { orderId: order.id } })}
        onCancel={() => handleCancel()}
        onPay={
          order.paystack_authorization_url
            ? () => WebBrowser.openBrowserAsync(order.paystack_authorization_url!)
            : undefined
        }
        cancelling={busy === "cancel"}
      />
    );
  }

  const shareTrip = () => {
    if (!order) return;
    const rider = riderAccount(order.rider);
    Share.share({
      message: `I'm on an ABK Ride trip to ${order.dropoff_address}.${
        rider ? ` Rider: ${fullName(rider)}` : ""
      }${profile?.plate_number ? ` (${profile.plate_number})` : ""}.`,
    }).catch(() => {});
  };

  return (
    <View className="flex-1 bg-canvas">
      <AppMap
        ref={mapRef}
        pickup={mapPickup}
        dropoff={mapDropoff}
        vehicles={vehicles}
        route={
          step === "TRIP"
            ? onTrip && tripRoute.isRoad
              ? tripRoute.coordinates
              : undefined
            : showPlanned && plannedRoute.isRoad
              ? plannedRoute.coordinates
              : undefined
        }
        approach={
          step === "TRIP"
            ? onTrip
              ? tripRoute.isRoad
                ? undefined
                : tripRoute.coordinates
              : approachRoute.coordinates
            : showPlanned && !plannedRoute.isRoad
              ? plannedRoute.coordinates
              : undefined
        }
        followVehicleId={step === "TRIP" && order ? `rider-${order.id}` : null}
        fitKey={fitKey}
        edgePadding={{ bottom: sheetHeight + 30, top: 130 }}
        initialRegion={
          myLocation
            ? { ...myLocation, latitudeDelta: 0.02, longitudeDelta: 0.02 }
            : undefined
        }
        onUserGesture={() => setCollapseSignal((n) => n + 1)}
      />

      <MapTopBar
        onBack={step === "OPTIONS" || step === "PAYMENT" ? goBack : undefined}
        onRecenter={() => (step === "IDLE" && myLocation ? mapRef.current?.centerOn(myLocation) : mapRef.current?.fitAll())}
        onShare={step === "TRIP" ? shareTrip : undefined}
        title={
          step === "OPTIONS"
            ? isRide
              ? "Choose a ride"
              : "Delivery options"
            : step === "PAYMENT"
              ? "Payment"
              : undefined
        }
        sheetHeight={sheetHeight}
      />

      <MapSheet
        footer={footer}
        onHeightChange={setSheetHeight}
        collapseSignal={collapseSignal}
        maxHeightRatio={step === "OPTIONS" ? 0.7 : 0.64}
      >
        {content}
      </MapSheet>

      <PlaceSearch
        visible={!!searchOpen}
        initialField={searchOpen ?? "dropoff"}
        onClose={() => setSearchOpen(null)}
        onDone={() => {
          setSearchOpen(null);
          if (step === "IDLE") b.setStep("OPTIONS");
        }}
      />

      <RatingSheet orderId={b.ratingOrderId} onDone={() => b.setRatingOrderId(null)} />
    </View>
  );
}
