import { sseUrl } from "../client";
import type EventSource from "react-native-sse";
import { createEventSource } from "@/lib/mock/event-source";
import { OrderRead } from "../actions/orders.actions";

let orderEventSource: EventSource | null = null;

// /sse/orders?token={jwt_token}
// SSE endpoint for order events (new orders for riders, updates for customer/rider). Requires token query parameter.

export const connectOrdersSSE = (
  token: string,
  onOrderUpdate: (order: OrderRead) => void,
) => {
  const url = sseUrl("/sse/orders", { token });

  orderEventSource = createEventSource(url);

  orderEventSource.addEventListener("open", () => {
    console.log("Orders SSE: Connection established");
  });

  const handleOrderUpdate = (event: any) => {
    try {
      if (!event.data) {
        console.warn(
          `Orders SSE: Event '${event.type}' received with empty data`,
        );
        return;
      }
      const data: OrderRead = JSON.parse(event.data);
      onOrderUpdate(data);
    } catch (err) {
      console.error(
        `Orders SSE: Failed to parse order data from '${event.type}'`,
        err,
      );
      console.debug("Orders SSE: Raw data causing failure:", event.data);
    }
  };

  orderEventSource.addEventListener("order" as any, handleOrderUpdate);
  orderEventSource.addEventListener("new_order" as any, handleOrderUpdate);
  orderEventSource.addEventListener("message" as any, handleOrderUpdate);

  orderEventSource.addEventListener("heartbeat" as any, () => {
    console.log("Orders SSE: Heartbeat received");
  });

  orderEventSource.addEventListener("error", (error: any) => {
    console.log("Orders SSE: Stream error", error);
  });

  return orderEventSource;
};

export const disconnectOrdersSSE = () => {
  orderEventSource?.close();
  orderEventSource = null;
};
