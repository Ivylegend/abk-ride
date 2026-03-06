import EventSource from "react-native-sse";
import { NotificationFull } from "../actions/notifications.actions";

// SSE endpoint for real-time notifications.

// Requires:

// token: JWT authentication token as query parameter
// Example: GET /sse/notifications?token={jwt_token}

// Returns:

// EventSourceResponse with real-time notification events
// Events:

// connected: Initial connection confirmation
// notification: New notification data
// heartbeat: Keep-alive message (every 30 seconds)

let eventSource: EventSource | null = null;

export const connectNotificationsSSE = (
  token: string,
  onNotification: (notification: NotificationFull) => void,
) => {
  const url = `${process.env.EXPO_PUBLIC_API_URL}/sse/notifications?token=${token}`;

  eventSource = new EventSource(url);

  eventSource.addEventListener("open", () => {
    console.log("SSE connected");
  });

  eventSource.addEventListener("connected", (event: any) => {
    console.log("Connection confirmed:", event.data);
  });

  eventSource.addEventListener("notification", (event: any) => {
    try {
      const data: NotificationFull = JSON.parse(event.data);
      onNotification(data);
    } catch (err) {
      console.log("Notification parse error", err);
    }
  });

  eventSource.addEventListener("heartbeat", () => {
    console.log("Heartbeat received");
  });

  eventSource.addEventListener("error", (error: any) => {
    console.log("SSE error:", error);
  });

  return eventSource;
};

export const disconnectNotificationsSSE = () => {
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
};
