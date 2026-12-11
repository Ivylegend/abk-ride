/** In-memory pub/sub standing in for the backend's SSE streams. */
type Handler = (event: string, data: unknown) => void;

const channels = new Map<string, Set<Handler>>();

export const mockBus = {
  on(channel: string, handler: Handler) {
    let set = channels.get(channel);
    if (!set) channels.set(channel, (set = new Set()));
    set.add(handler);
    return () => {
      set!.delete(handler);
    };
  },
  emit(channel: string, event: string, data: unknown) {
    // Async, like a network push, so emitters never re-enter React mid-render.
    setTimeout(() => channels.get(channel)?.forEach((h) => h(event, data)), 0);
  },
};

/** SSE channel names, mirroring the backend paths. */
export const CH = {
  orders: "orders",
  jobBids: "job_bids",
  notifications: "notifications",
  riderLocation: (orderId: string) => `rider_location:${orderId}`,
  chat: (orderId: string) => `chat:${orderId}`,
};
