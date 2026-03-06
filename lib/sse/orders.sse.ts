import EventSource from "react-native-sse";
import { OrderRead } from "../actions/orders.actions";

let orderEventSource: EventSource | null = null;

// /sse/orders?token={jwt_token}
// SSE endpoint for order events (new orders for riders, updates for customer/rider). Requires token query parameter.

export const connectOrdersSSE = (
  token: string,
  onOrderUpdate: (order: OrderRead) => void,
) => {
  const url = `${process.env.EXPO_PUBLIC_API_URL}/sse/orders?token=${token}`;

  orderEventSource = new EventSource(url);

  orderEventSource.addEventListener("open", () => {
    console.log("Orders SSE connected");
  });

  orderEventSource.addEventListener("order", (event: any) => {
    try {
      const data: OrderRead = JSON.parse(event.data);
      onOrderUpdate(data);
    } catch (err) {
      console.error("Order parse error", err);
    }
  });

  orderEventSource.addEventListener("heartbeat", () => {
    console.log("Orders heartbeat");
  });

  orderEventSource.addEventListener("error", (error: any) => {
    console.log("Orders SSE error", error);
  });

  return orderEventSource;
};

export const disconnectOrdersSSE = () => {
  orderEventSource?.close();
  orderEventSource = null;
};
