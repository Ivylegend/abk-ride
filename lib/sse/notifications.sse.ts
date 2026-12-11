import { sseUrl } from "../client";
import type EventSource from "react-native-sse";
import { createEventSource } from "@/lib/mock/event-source";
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
  const url = sseUrl("/sse/notifications", { token });

  eventSource = createEventSource(url);

  eventSource.addEventListener("open" as any, () => {
    console.log("Notifications SSE: Connection opened");
  });

  eventSource.addEventListener("connected" as any, (event: any) => {
    console.log("Notifications SSE: Connection confirmed", event.data);
  });

  const handleNotification = (event: any) => {
    console.log(
      `Notifications SSE: Received '${event.type}' event`,
      event.data,
    );
    try {
      if (!event.data) return;
      const data: NotificationFull = JSON.parse(event.data);
      onNotification(data);
    } catch (err) {
      console.error(
        `Notifications SSE: Failed to parse notification data from '${event.type}'`,
        err,
      );
    }
  };

  eventSource.addEventListener("notification" as any, handleNotification);
  eventSource.addEventListener("message" as any, handleNotification);

  eventSource.addEventListener("heartbeat" as any, () => {
    console.log("Notifications SSE: Heartbeat received");
  });

  eventSource.addEventListener("error" as any, (error: any) => {
    console.log("Notifications SSE: Stream error", error);
  });

  return eventSource;
};

export const disconnectNotificationsSSE = () => {
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
};
