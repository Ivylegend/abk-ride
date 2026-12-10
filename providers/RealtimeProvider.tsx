import { JobBidResponse } from "@/lib/actions/job-bids.actions";
import {
  NotificationFull,
  registerPushToken,
} from "@/lib/actions/notifications.actions";
import { OrderRead } from "@/lib/actions/orders.actions";
import { RiderRead } from "@/lib/actions/riders.actions";
import { registerForPushNotificationsAsync } from "@/lib/notifications";
import { connectJobBidsSSE, disconnectJobBidsSSE } from "@/lib/sse/job-bids.sse";
import {
  connectNotificationsSSE,
  disconnectNotificationsSSE,
} from "@/lib/sse/notifications.sse";
import { connectOrdersSSE, disconnectOrdersSSE } from "@/lib/sse/orders.sse";
import { subscribeRiderLocation } from "@/lib/sse/riders.sse";
import { useAuthStore } from "@/store/auth-store";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

interface RealtimeContextType {
  orders: OrderRead[];
  notifications: NotificationFull[];
  jobBids: JobBidResponse[];
  /** Live rider positions keyed by order id. */
  riderLocations: Record<string, RiderRead>;
  /** Start/stop streaming the assigned rider's location for an order. */
  trackOrder: (orderId: string) => void;
  untrackOrder: (orderId: string) => void;
  /** Most recent order a rider's bid was accepted on (rider side). */
  acceptedOrderId: string | null;
  clearAcceptedOrder: () => void;
  upsertOrder: (order: OrderRead) => void;

  /** @deprecated — single-order helpers kept for older screens. */
  activeRiderLocation: RiderRead | null;
  trackRiderLocation: (orderId: string | null) => void;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

const upsert = <T extends { id: string }>(list: T[], item: T) => {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [item, ...list];
  const next = [...list];
  next[i] = { ...next[i], ...item };
  return next;
};

/** Remounts the realtime state per session so nothing leaks across logins. */
export const RealtimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accessToken, isAuthenticated } = useAuthStore();
  const session = isAuthenticated && accessToken ? accessToken : null;
  return (
    <RealtimeSession key={session ?? "signed-out"} token={session}>
      {children}
    </RealtimeSession>
  );
};

const RealtimeSession: React.FC<{ token: string | null; children: React.ReactNode }> = ({
  token: accessToken,
  children,
}) => {
  const isAuthenticated = !!accessToken;
  const queryClient = useQueryClient();
  const router = useRouter();

  const [orders, setOrders] = useState<OrderRead[]>([]);
  const [notifications, setNotifications] = useState<NotificationFull[]>([]);
  const [jobBids, setJobBids] = useState<JobBidResponse[]>([]);
  const [riderLocations, setRiderLocations] = useState<Record<string, RiderRead>>({});
  const [trackedIds, setTrackedIds] = useState<string[]>([]);
  const [acceptedOrderId, setAcceptedOrderId] = useState<string | null>(null);
  const [lastTracked, setLastTracked] = useState<string | null>(null);

  const upsertOrder = useCallback(
    (order: OrderRead) => {
      setOrders((prev) => upsert(prev, order));
      queryClient.setQueryData(["order", order.id], (old: OrderRead | undefined) =>
        old ? { ...old, ...order } : order,
      );
    },
    [queryClient],
  );

  // ---------------------------------------------------------------- streams
  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    connectOrdersSSE(accessToken, (updated) => {
      upsertOrder(updated);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    });

    connectNotificationsSSE(accessToken, (notification) => {
      setNotifications((prev) => [notification, ...prev].slice(0, 50));
      Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.message,
          data: { action_url: notification.action_url },
        },
        trigger: null,
      }).catch(() => {});
    });

    connectJobBidsSSE(
      accessToken,
      (bid) => {
        setJobBids((prev) => upsert(prev, bid));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      },
      (acceptedOrder) => {
        upsertOrder(acceptedOrder);
        setAcceptedOrderId(acceptedOrder.id);
        queryClient.invalidateQueries({ queryKey: ["orders"] });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      },
    );

    return () => {
      disconnectOrdersSSE();
      disconnectNotificationsSSE();
      disconnectJobBidsSSE();
    };
  }, [isAuthenticated, accessToken, upsertOrder, queryClient]);

  // ------------------------------------------------------ push notifications
  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    registerForPushNotificationsAsync()
      .then((token) => {
        if (token) return registerPushToken(token);
      })
      .catch((err) => console.log("Push registration failed:", err?.message));

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const url = response.notification.request.content.data?.action_url as string | undefined;
      // Only follow in-app paths, never arbitrary URLs from a payload.
      if (url && url.startsWith("/")) {
        try {
          router.push(url as any);
        } catch {}
      }
    });
    return () => subscription.remove();
  }, [isAuthenticated, accessToken, router]);

  // ------------------------------------------------- rider location streams
  const trackedKey = trackedIds.join(",");
  useEffect(() => {
    if (!isAuthenticated || !accessToken || trackedIds.length === 0) return;
    const unsubs = trackedIds.map((orderId) =>
      subscribeRiderLocation(accessToken, orderId, (rider) => {
        setRiderLocations((prev) => ({ ...prev, [orderId]: rider }));
      }),
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, accessToken, trackedKey]);

  const trackOrder = useCallback((orderId: string) => {
    setLastTracked(orderId);
    setTrackedIds((prev) => (prev.includes(orderId) ? prev : [...prev, orderId]));
  }, []);

  const untrackOrder = useCallback((orderId: string) => {
    setTrackedIds((prev) => prev.filter((id) => id !== orderId));
    setRiderLocations((prev) => {
      const next = { ...prev };
      delete next[orderId];
      return next;
    });
  }, []);

  const trackRiderLocation = useCallback(
    (orderId: string | null) => {
      if (orderId) trackOrder(orderId);
      else if (lastTracked) untrackOrder(lastTracked);
    },
    [trackOrder, untrackOrder, lastTracked],
  );

  const clearAcceptedOrder = useCallback(() => setAcceptedOrderId(null), []);

  const value = useMemo<RealtimeContextType>(
    () => ({
      orders,
      notifications,
      jobBids,
      riderLocations,
      trackOrder,
      untrackOrder,
      acceptedOrderId,
      clearAcceptedOrder,
      upsertOrder,
      activeRiderLocation: lastTracked ? (riderLocations[lastTracked] ?? null) : null,
      trackRiderLocation,
    }),
    [
      orders,
      notifications,
      jobBids,
      riderLocations,
      trackOrder,
      untrackOrder,
      acceptedOrderId,
      clearAcceptedOrder,
      upsertOrder,
      trackRiderLocation,
      lastTracked,
    ],
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
};

export const useRealtime = () => {
  const context = useContext(RealtimeContext);
  if (context === undefined) {
    throw new Error("useRealtime must be used within a RealtimeProvider");
  }
  return context;
};
