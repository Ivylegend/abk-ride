import EventSource from "react-native-sse";
import { RiderProfile } from "../actions/riders.actions";

let riderEventSource: EventSource | null = null;

// SSE endpoint for live rider location on a given order. Requires token and order_id. Caller must be the order's customer or assigned rider.
// Example: GET /sse/rider_location?token={jwt_token}&order_id={order_id}

export const connectRidersSSE = (
  token: string,
  orderId: string,
  onRiderUpdate: (rider: RiderProfile) => void,
) => {
  const url = `${process.env.EXPO_PUBLIC_API_URL}/sse/riders?token=${token}&order_id=${orderId}`;

  riderEventSource = new EventSource(url);

  riderEventSource.addEventListener("open", () => {
    console.log("Riders SSE connected");
  });

  riderEventSource.addEventListener("rider_update", (event: any) => {
    try {
      const data: RiderProfile = JSON.parse(event.data);
      onRiderUpdate(data);
    } catch (err) {
      console.error("Rider parse error", err);
    }
  });

  riderEventSource.addEventListener("heartbeat", () => {
    console.log("Riders heartbeat");
  });

  riderEventSource.addEventListener("error", (error: any) => {
    console.log("Riders SSE error", error);
  });

  return riderEventSource;
};

export const disconnectRidersSSE = () => {
  riderEventSource?.close();
  riderEventSource = null;
};
