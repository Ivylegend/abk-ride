import { createEventSource } from "@/lib/mock/event-source";
import { sseUrl } from "../client";
import { RiderRead } from "../actions/riders.actions";

// SSE endpoint for live rider location on a given order. Requires token and
// order_id. Caller must be the order's customer or assigned rider.
// GET /sse/rider_location?token={jwt_token}&order_id={order_id}

/**
 * Subscribe to a rider's live location for one order. Returns an unsubscribe
 * function. Multiple orders can be tracked at once (e.g. a customer with a
 * ride and a parcel in flight).
 */
export const subscribeRiderLocation = (
  token: string,
  orderId: string,
  onRiderUpdate: (rider: RiderRead) => void,
) => {
  const source = createEventSource(sseUrl("/sse/rider_location", { token, order_id: orderId }));

  const handle = (event: any) => {
    if (!event?.data) return;
    try {
      onRiderUpdate(JSON.parse(event.data) as RiderRead);
    } catch (err) {
      console.warn("Rider location SSE: parse error", err);
    }
  };

  source.addEventListener("rider_update" as any, handle);
  source.addEventListener("message" as any, handle);
  source.addEventListener("error" as any, (error: any) => {
    console.log("Rider location SSE error", error?.message ?? error);
  });

  return () => {
    source.removeAllEventListeners();
    source.close();
  };
};

// Back-compat wrappers ----------------------------------------------------

let legacyUnsubscribe: (() => void) | null = null;

export const connectRidersSSE = (
  token: string,
  orderId: string,
  onRiderUpdate: (rider: RiderRead) => void,
) => {
  legacyUnsubscribe?.();
  legacyUnsubscribe = subscribeRiderLocation(token, orderId, onRiderUpdate);
};

export const disconnectRidersSSE = () => {
  legacyUnsubscribe?.();
  legacyUnsubscribe = null;
};
