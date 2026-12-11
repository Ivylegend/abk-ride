// chat.actions.ts — [NEW] in-trip chat between customer and rider.
// Contract documented in docs/ride-courier-endpoints.md. Until the backend
// ships these routes the chat screen falls back to call / SMS.

import { createEventSource } from "@/lib/mock/event-source";
import { apiClient, sseUrl } from "../client";

export interface ChatMessage {
  id: string;
  order_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at?: string | null;
}

export const getOrderMessages = async (orderId: string): Promise<ChatMessage[]> => {
  const res = await apiClient.get<ChatMessage[] | { items: ChatMessage[] }>(
    `/api/v1/orders/${orderId}/messages`,
  );
  const data = res.data as any;
  return Array.isArray(data) ? data : (data?.items ?? []);
};

export const sendOrderMessage = async (
  orderId: string,
  body: string,
): Promise<ChatMessage> => {
  const res = await apiClient.post<ChatMessage>(`/api/v1/orders/${orderId}/messages`, {
    body,
  });
  return res.data;
};

/** GET /sse/chat?token=…&order_id=… emits `message` events. */
export const subscribeOrderChat = (
  token: string,
  orderId: string,
  onMessage: (m: ChatMessage) => void,
) => {
  const source = createEventSource(sseUrl("/sse/chat", { token, order_id: orderId }));
  const handle = (event: any) => {
    if (!event?.data) return;
    try {
      onMessage(JSON.parse(event.data));
    } catch {}
  };
  source.addEventListener("message" as any, handle);
  source.addEventListener("chat_message" as any, handle);
  return () => {
    source.removeAllEventListeners();
    source.close();
  };
};
