/**
 * Rider (driver) home: go online, stream GPS, bid on nearby requests and run
 * the active job queue (one ride at a time, or several courier drops).
 */
import AppMap, { AppMapHandle } from "@/components/AppMap";
import MapSheet from "@/components/home/map-sheet";
import MapTopBar from "@/components/home/map-top-bar";
import type { MapVehicle } from "@/components/map/markers";
import {
  IncomingRequestCard,
  JobCard,
  JobQueue,
  OfflinePanel,
  OtpSheet,
  RiderStatsRow,
  SearchingForTrips,
  SetupRequiredCard,
} from "@/components/rider/rider-panels";
import { palette, shadows } from "@/constants/theme";
import { useCurrentLocation } from "@/hooks/use-current-location";
import { useRiderLocationBroadcast } from "@/hooks/use-rider-location-broadcast";
import { useRoute } from "@/hooks/use-route";
import { postJobBid } from "@/lib/actions/job-bids.actions";
import {
  arriveAtPickup,
  ASSIGNED_STATUSES,
  completeTrip,
  getMyOrders,
  ON_TRIP_STATUSES,
  OrderRead,
  startTrip,
  verifyDropoffOtpAndCompleted,
  verifyPickupOtpAndInTransit,
} from "@/lib/actions/orders.actions";
import {
  getMyRiderProfile,
  isRiderProfileComplete,
  RiderDetail,
  updateMyLocation,
} from "@/lib/actions/riders.actions";
import { getErrorMessage, isNotImplemented } from "@/lib/client";
import { isValidCoord, LatLng, toLatLng } from "@/lib/geo";
import { dropoffOf, pickupOf, riderAccount, riderProfile, serviceOf } from "@/lib/order-helpers";
import { requestBackgroundPermission, stopBackgroundLocation } from "@/lib/background-location";
import { artForVehicleType } from "@/lib/vehicles";
import { useRealtime } from "@/providers/RealtimeProvider";
import { useAuthStore } from "@/store/auth-store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Linking, Platform, Pressable, Text, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const isMine = (o: OrderRead, userId?: string, profileId?: string) => {
  const acc = riderAccount(o.rider);
  const prof = riderProfile(o.rider);
  return (!!userId && acc?.id === userId) || (!!profileId && prof?.id === profileId);
};

const newest = (a: OrderRead, b: OrderRead) =>
  new Date(b.updated_at || 0).getTime() >= new Date(a.updated_at || 0).getTime() ? b : a;

export default function RiderHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const realtime = useRealtime();
  const mapRef = useRef<AppMapHandle>(null);
  const { coords: deviceCoords } = useCurrentLocation();

  const [sheetHeight, setSheetHeight] = useState(300);
  const [collapseSignal, setCollapseSignal] = useState(0);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [bidOn, setBidOn] = useState<Record<string, "sending" | "sent">>({});
  const [arrived, setArrived] = useState<Record<string, boolean>>({});
  const [otp, setOtp] = useState<{ orderId: string; kind: "pickup" | "dropoff" } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // ---------------------------------------------------------------- profile
  const profileQuery = useQuery({
    queryKey: ["riderProfile"],
    queryFn: getMyRiderProfile,
    retry: (count, err: any) => err?.response?.status !== 404 && count < 2,
  });
  const profile = profileQuery.data;
  const hasProfile = !!profile && !profileQuery.isError;
  const complete = isRiderProfileComplete(profile);
  // Optimistic override while the availability request is in flight.
  const [onlineOverride, setOnlineOverride] = useState<boolean | null>(null);
  const online = onlineOverride ?? !!profile?.is_available;

  // ------------------------------------------------------------------ jobs
  const ordersQuery = useQuery({
    queryKey: ["orders", "rider"],
    queryFn: () => getMyOrders(1, 30),
    enabled: hasProfile,
    refetchInterval: 15000,
  });

  const activeJobs = useMemo(() => {
    const map = new Map<string, OrderRead>();
    const myIds = new Set((ordersQuery.data ?? []).map((o) => o.id));
    const consider = (o: OrderRead) => {
      const assignedOrOnTrip =
        ASSIGNED_STATUSES.includes(o.status) || ON_TRIP_STATUSES.includes(o.status);
      const prev = map.get(o.id);
      if (prev) {
        const merged = newest(prev, o);
        if (ASSIGNED_STATUSES.includes(merged.status) || ON_TRIP_STATUSES.includes(merged.status))
          map.set(o.id, merged);
        else map.delete(o.id);
        return;
      }
      if (!assignedOrOnTrip) return;
      if (
        myIds.has(o.id) ||
        o.id === realtime.acceptedOrderId ||
        isMine(o, user?.id as string | undefined, profile?.id)
      ) {
        map.set(o.id, o);
      }
    };
    (ordersQuery.data ?? []).forEach(consider);
    realtime.orders.forEach(consider);
    return [...map.values()].sort(
      (a, b) => new Date(a.accepted_at || a.created_at).getTime() - new Date(b.accepted_at || b.created_at).getTime(),
    );
  }, [ordersQuery.data, realtime.orders, realtime.acceptedOrderId, user?.id, profile?.id]);

  const hasRide = activeJobs.some((o) => serviceOf(o) === "ride");
  const hasJobs = activeJobs.length > 0;
  const focused =
    activeJobs.find((o) => o.id === focusedId) ??
    activeJobs.find((o) => o.id === realtime.acceptedOrderId) ??
    activeJobs[0] ??
    null;

  // Stream GPS while online or carrying a job.
  const { fix, error: gpsError, backgroundActive } = useRiderLocationBroadcast(
    hasProfile && (online || hasJobs),
  );
  const myPos: LatLng | null =
    fix?.coordinate ??
    (deviceCoords as LatLng | null) ??
    toLatLng(profile?.current_lat as any, profile?.current_lng as any);

  // Incoming requests (vehicle-matched when the backend tags orders).
  const incoming = useMemo(() => {
    if (!online || hasRide) return [];
    const myType = profile?.vehicle_type === "bicycle" ? "motorcycle" : profile?.vehicle_type;
    return realtime.orders
      .filter((o) => o.status === "searching" && !dismissed.includes(o.id))
      .filter((o) => !o.vehicle_type || !myType || o.vehicle_type === myType)
      // While carrying courier jobs, only stack more courier jobs.
      .filter((o) => !hasJobs || serviceOf(o) === "courier")
      // Arrival order keeps cards from jumping under the rider's finger when
      // a new request comes in (each card shows its own distance).
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }, [realtime.orders, online, hasRide, hasJobs, dismissed, profile?.vehicle_type]);

  // A customer picked our offer: refresh jobs and show a banner for a few seconds.
  const acceptedId = realtime.acceptedOrderId;
  const { clearAcceptedOrder } = realtime;
  useEffect(() => {
    if (!acceptedId) return;
    queryClient.invalidateQueries({ queryKey: ["orders", "rider"] });
    const t = setTimeout(clearAcceptedOrder, 3800);
    return () => clearTimeout(t);
  }, [acceptedId, clearAcceptedOrder, queryClient]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);
  const banner = toast ?? (acceptedId ? "Offer accepted. Head to pickup." : null);

  // ------------------------------------------------------------- mutations
  const availability = useMutation({
    mutationFn: async (next: boolean) => {
      // Stop background uploads first so a late fix can't flip us back online.
      if (!next) await stopBackgroundLocation();
      const pos = next ? myPos : null;
      if (next && !pos) throw new Error("We need your location to put you online.");
      return updateMyLocation({
        is_available: next,
        current_lat: pos?.latitude ?? null,
        current_lng: pos?.longitude ?? null,
        heading: fix?.heading ?? null,
      });
    },
    onMutate: (next) => setOnlineOverride(next),
    onSuccess: (p: RiderDetail) => {
      queryClient.setQueryData(["riderProfile"], p);
      setOnlineOverride(null);
    },
    onError: (e) => {
      setOnlineOverride(null);
      Alert.alert("Couldn't update status", getErrorMessage(e));
    },
  });

  /** Explain, then ask for "Always" location so trips keep tracking with the screen off. */
  const askedBackground = useRef(false);
  const goOnline = async () => {
    if (!askedBackground.current) {
      askedBackground.current = true;
      const perm = await Location.getBackgroundPermissionsAsync().catch(() => null);
      if (perm && !perm.granted && perm.canAskAgain) {
        await new Promise<void>((resolve) =>
          Alert.alert(
            "Keep sharing location in the background",
            Platform.OS === "ios"
              ? "So customers can follow your vehicle when your screen is off, choose “Change to Always Allow” on the next prompt. Location is only shared while you’re online or on a trip."
              : "So customers can follow your vehicle when the app is in the background, choose “Allow all the time” on the next screen. Location is only shared while you’re online or on a trip.",
            [
              { text: "Not now", style: "cancel", onPress: () => resolve() },
              {
                text: "Continue",
                onPress: () => {
                  requestBackgroundPermission().finally(() => resolve());
                },
              },
            ],
          ),
        );
      }
    }
    availability.mutate(true);
  };

  const sendBid = async (order: OrderRead) => {
    setBidOn((s) => ({ ...s, [order.id]: "sending" }));
    try {
      await postJobBid(order.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setBidOn((s) => ({ ...s, [order.id]: "sent" }));
    } catch (e) {
      setBidOn((s) => {
        const n = { ...s };
        delete n[order.id];
        return n;
      });
      Alert.alert("Offer not sent", getErrorMessage(e));
    }
  };

  const applyUpdate = useCallback(
    (o: OrderRead | undefined) => {
      if (o?.id) realtime.upsertOrder(o);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["riderProfile"] });
    },
    [queryClient, realtime],
  );

  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<OrderRead>, missing: string) => {
    setBusy(key);
    try {
      const updated = await fn();
      applyUpdate(updated);
      return true;
    } catch (e) {
      if (isNotImplemented(e)) Alert.alert("Not available yet", missing);
      else Alert.alert("Something went wrong", getErrorMessage(e));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const onArrive = async (o: OrderRead) => {
    setArrived((s) => ({ ...s, [o.id]: true }));
    setBusy(`arrive-${o.id}`);
    try {
      await arriveAtPickup(o.id);
    } catch (e) {
      // Arrival is a courtesy notification; the flow continues without it.
      if (!isNotImplemented(e)) console.log("arrive failed", getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const onStartRide = (o: OrderRead) =>
    run(`start-${o.id}`, () => startTrip(o.id), "Starting rides needs the start-trip endpoint on the server.");

  const onEndRide = async (o: OrderRead) => {
    const ok = await run(
      `end-${o.id}`,
      () => completeTrip(o.id),
      "Ending rides needs the complete-trip endpoint on the server.",
    );
    if (ok) {
      setToast("Trip completed. Nice work!");
      setFocusedId(null);
    }
  };

  const onVerifyCode = async (code: string) => {
    if (!otp) return false;
    const { orderId, kind } = otp;
    const ok = await run(
      `otp-${orderId}`,
      () =>
        kind === "pickup"
          ? verifyPickupOtpAndInTransit(orderId, code)
          : verifyDropoffOtpAndCompleted(orderId, code),
      "Code verification isn't available on the server.",
    );
    if (ok) {
      setOtp(null);
      setToast(kind === "pickup" ? "Package picked up." : "Delivered! Payment is on its way.");
      if (kind === "dropoff") setFocusedId(null);
    }
    return ok;
  };

  // ------------------------------------------------------------------- map
  const focusPickup = focused ? pickupOf(focused) : null;
  const focusDrop = focused ? dropoffOf(focused) : null;
  const onTrip = !!focused && ON_TRIP_STATUSES.includes(focused.status);
  const target = onTrip ? focusDrop : focusPickup;
  const route = useRoute(focused ? myPos : null, target, 28);
  const previewOrder = !focused ? incoming[0] : null;

  const vehicles: MapVehicle[] = useMemo(
    () =>
      isValidCoord(myPos)
        ? [
            {
              id: "me",
              coordinate: myPos,
              heading: fix?.heading ?? undefined,
              art: artForVehicleType(profile?.vehicle_type),
              active: online || hasJobs,
              title: "You",
            },
          ]
        : [],
    [myPos, fix?.heading, profile?.vehicle_type, online, hasJobs],
  );

  const fitKey = [focused?.id, focused?.status, previewOrder?.id, Math.round(sheetHeight / 40)].join("|");

  const call = (phone?: string | null) => {
    if (!phone) return Alert.alert("No phone number", "This customer has no phone number on file.");
    Linking.openURL(`tel:${phone}`).catch(() => {});
  };

  // ----------------------------------------------------------------- sheet
  let content: React.ReactNode;
  let footer: React.ReactNode = null;

  if (profileQuery.isLoading) {
    content = <SearchingForTrips loading />;
  } else if (!hasProfile || !complete) {
    content = (
      <SetupRequiredCard
        started={hasProfile}
        onPress={() =>
          router.push(hasProfile ? "/rider/onboarding/vehicle-info" : "/rider/onboarding")
        }
      />
    );
  } else if (focused) {
    content = (
      <>
        {activeJobs.length > 1 && (
          <JobQueue jobs={activeJobs} focusedId={focused.id} onFocus={setFocusedId} />
        )}
        <JobCard
          order={focused}
          myPos={myPos}
          distanceKm={route.distanceKm}
          etaMin={route.durationMin}
          arrived={!!arrived[focused.id]}
          busyKey={busy}
          onCall={() => call(focused.customer?.phone_number || focused.recipient_phone)}
          onCallReceiver={() => call(focused.recipient_phone)}
          onChat={() => router.push(`/chat/${focused.id}`)}
          onNavigate={() => {
            const t = onTrip ? focusDrop : focusPickup;
            if (t) Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${t.latitude},${t.longitude}`).catch(() => {});
          }}
          onArrive={() => onArrive(focused)}
          onStartRide={() => onStartRide(focused)}
          onEndRide={() => onEndRide(focused)}
          onEnterCode={(kind) => setOtp({ orderId: focused.id, kind })}
        />
        {incoming.length > 0 && (
          <View className="mt-5">
            <Text className="mb-2 font-heading-extrabold text-[15px] text-ink">
              Stack another delivery
            </Text>
            {incoming.slice(0, 3).map((o) => (
              <IncomingRequestCard
                key={o.id}
                order={o}
                myPos={myPos}
                bidState={bidOn[o.id]}
                onBid={() => sendBid(o)}
                onSkip={() => setDismissed((d) => [...d, o.id])}
                compact
              />
            ))}
          </View>
        )}
      </>
    );
  } else if (!online) {
    content = (
      <OfflinePanel
        profile={profile!}
        busy={availability.isPending}
        onGoOnline={goOnline}
      />
    );
  } else {
    content = (
      <>
        <RiderStatsRow profile={profile!} />
        <Pressable
          onPress={backgroundActive ? undefined : () => Linking.openSettings()}
          className="mt-3 flex-row items-center rounded-2xl bg-canvas px-3.5 py-2.5"
        >
          <View
            style={{ backgroundColor: backgroundActive ? palette.brand : palette.amber }}
            className="mr-2 h-2 w-2 rounded-full"
          />
          <Text className="flex-1 font-body text-xs text-ink-2">
            {backgroundActive
              ? "Location sharing continues when the app is in the background."
              : "Location is shared only while the app is open. Tap to allow “Always”."}
          </Text>
        </Pressable>
        {incoming.length === 0 ? (
          <SearchingForTrips />
        ) : (
          <View className="mt-4">
            <Text className="mb-2.5 font-heading-extrabold text-[17px] text-ink">
              {incoming.length} request{incoming.length > 1 ? "s" : ""} nearby
            </Text>
            {incoming.map((o) => (
              <IncomingRequestCard
                key={o.id}
                order={o}
                myPos={myPos}
                bidState={bidOn[o.id]}
                onBid={() => sendBid(o)}
                onSkip={() => setDismissed((d) => [...d, o.id])}
              />
            ))}
          </View>
        )}
      </>
    );
  }

  const canToggle = hasProfile && complete && !hasJobs;

  return (
    <View className="flex-1 bg-canvas">
      <AppMap
        ref={mapRef}
        pickup={
          focusPickup
            ? { coordinate: focusPickup, label: onTrip ? undefined : "Pickup" }
            : previewOrder
              ? { coordinate: pickupOf(previewOrder)!, label: "Request" }
              : null
        }
        dropoff={focusDrop ? { coordinate: focusDrop, label: onTrip ? "Drop-off" : undefined } : null}
        vehicles={vehicles}
        route={focused && route.isRoad ? route.coordinates : undefined}
        approach={focused && !route.isRoad ? route.coordinates : undefined}
        followVehicleId={focused ? "me" : null}
        fitKey={fitKey}
        edgePadding={{ bottom: sheetHeight + 30, top: 130 }}
        initialRegion={
          myPos ? { ...myPos, latitudeDelta: 0.018, longitudeDelta: 0.018 } : undefined
        }
        onUserGesture={() => setCollapseSignal((n) => n + 1)}
      />

      <MapTopBar
        sheetHeight={sheetHeight}
        onRecenter={() => (myPos && !focused ? mapRef.current?.centerOn(myPos) : mapRef.current?.fitAll())}
        center={
          canToggle || hasJobs ? (
            <OnlineSwitch
              online={online || hasJobs}
              busy={availability.isPending}
              locked={hasJobs}
              onToggle={() => (online ? availability.mutate(false) : goOnline())}
            />
          ) : undefined
        }
      />

      {(banner || gpsError) && (
        <Animated.View
          entering={FadeInUp}
          exiting={FadeOutUp}
          style={[{ position: "absolute", top: insets.top + 64, left: 16, right: 16 }, shadows.md]}
          className={`rounded-2xl px-4 py-3 ${gpsError && !banner ? "bg-danger" : "bg-ink"}`}
        >
          <Text className="font-body-semibold text-sm text-white">{banner ?? gpsError}</Text>
        </Animated.View>
      )}

      <MapSheet
        footer={footer}
        onHeightChange={setSheetHeight}
        collapseSignal={collapseSignal}
        maxHeightRatio={0.66}
      >
        {content}
      </MapSheet>

      <OtpSheet
        visible={!!otp}
        kind={otp?.kind ?? "pickup"}
        loading={!!busy && busy.startsWith("otp-")}
        onClose={() => setOtp(null)}
        onSubmit={onVerifyCode}
      />
    </View>
  );
}

/* --------------------------------------------------------------------- */

function OnlineSwitch({
  online,
  busy,
  locked,
  onToggle,
}: {
  online: boolean;
  busy: boolean;
  locked: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        if (locked) return Alert.alert("On a job", "Finish your active jobs before going offline.");
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        onToggle();
      }}
      disabled={busy}
      accessibilityRole="switch"
      accessibilityState={{ checked: online, busy }}
      accessibilityLabel={online ? "Online. Tap to go offline" : "Offline. Tap to go online"}
      style={[shadows.md, { backgroundColor: online ? palette.ink : palette.surface }]}
      className="flex-row items-center rounded-full py-1.5 pl-1.5 pr-4"
    >
      <View
        style={{ backgroundColor: online ? palette.lime : palette.canvas }}
        className="mr-2.5 h-8 w-8 items-center justify-center rounded-full"
      >
        <View
          style={{ backgroundColor: online ? palette.brandDeep : palette.subtle }}
          className="h-2.5 w-2.5 rounded-full"
        />
      </View>
      <Text
        style={{ color: online ? "#FFFFFF" : palette.ink }}
        className="font-heading-bold text-sm"
      >
        {busy ? "Updating…" : online ? "Online" : "Go online"}
      </Text>
    </Pressable>
  );
}
