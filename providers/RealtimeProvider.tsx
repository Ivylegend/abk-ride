import { JobBidResponse } from "@/lib/actions/job-bids.actions";
import { NotificationFull } from "@/lib/actions/notifications.actions";
import { OrderRead } from "@/lib/actions/orders.actions";
import { RiderRead } from "@/lib/actions/riders.actions";
import {
  connectJobBidsSSE,
  disconnectJobBidsSSE,
} from "@/lib/sse/job-bids.sse";
import {
  connectNotificationsSSE,
  disconnectNotificationsSSE,
} from "@/lib/sse/notifications.sse";
import { connectOrdersSSE, disconnectOrdersSSE } from "@/lib/sse/orders.sse";
import { connectRidersSSE, disconnectRidersSSE } from "@/lib/sse/riders.sse";
import { useAuthStore } from "@/store/auth-store";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

interface RealtimeContextType {
  orders: OrderRead[];
  notifications: NotificationFull[];
  jobBids: JobBidResponse[];
  activeRiderLocation: RiderRead | null;
  trackRiderLocation: (orderId: string | null) => void;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(
  undefined,
);

export const RealtimeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { accessToken, isAuthenticated } = useAuthStore();
  const [orders, setOrders] = useState<OrderRead[]>([]);
  const [notifications, setNotifications] = useState<NotificationFull[]>([]);
  const [jobBids, setJobBids] = useState<JobBidResponse[]>([]);
  const [activeRiderLocation, setActiveRiderLocation] =
    useState<RiderRead | null>(null);
  const [trackedOrderId, setTrackedOrderId] = useState<string | null>(null);

  const trackRiderLocation = useCallback((orderId: string | null) => {
    setTrackedOrderId(orderId);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      // Disconnect everything if logged out
      disconnectOrdersSSE();
      disconnectNotificationsSSE();
      disconnectJobBidsSSE();
      disconnectRidersSSE();
      return;
    }

    // Connect to global streams
    connectOrdersSSE(accessToken, (updatedOrder) => {
      setOrders((prev) => {
        const index = prev.findIndex((o) => o.id === updatedOrder.id);
        if (index > -1) {
          const newOrders = [...prev];
          newOrders[index] = updatedOrder;
          return newOrders;
        }
        return [updatedOrder, ...prev];
      });
    });

    connectNotificationsSSE(accessToken, (notification) => {
      setNotifications((prev) => [notification, ...prev]);
    });

    connectJobBidsSSE(accessToken, (bid) => {
      setJobBids((prev) => {
        const index = prev.findIndex((b) => b.id === bid.id);
        if (index > -1) {
          const newBids = [...prev];
          newBids[index] = bid;
          return newBids;
        }
        return [bid, ...prev];
      });
    });

    return () => {
      disconnectOrdersSSE();
      disconnectNotificationsSSE();
      disconnectJobBidsSSE();
    };
  }, [isAuthenticated, accessToken]);

  // Handle Rider Location Stream (Conditional on trackedOrderId)
  useEffect(() => {
    if (isAuthenticated && accessToken && trackedOrderId) {
      connectRidersSSE(accessToken, trackedOrderId, (rider) => {
        setActiveRiderLocation(rider);
      });

      return () => {
        disconnectRidersSSE();
        setActiveRiderLocation(null);
      };
    }
  }, [isAuthenticated, accessToken, trackedOrderId]);

  return (
    <RealtimeContext.Provider
      value={{
        orders,
        notifications,
        jobBids,
        activeRiderLocation,
        trackRiderLocation,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
};

export const useRealtime = () => {
  const context = useContext(RealtimeContext);
  if (context === undefined) {
    throw new Error("useRealtime must be used within a RealtimeProvider");
  }
  return context;
};
