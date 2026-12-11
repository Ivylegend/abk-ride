import RNEventSource from "react-native-sse";
import { mockBus } from "./bus";
import { MOCK_API } from "./config";

type Listener = (event: { type: string; data: string | null }) => void;

/** Same surface as react-native-sse's EventSource, fed by the mock bus. */
class MockEventSource {
  private listeners = new Map<string, Set<Listener>>();
  private unsubscribe: () => void;

  constructor(url: string) {
    const stream = url.match(/\/sse\/([a-z_]+)/)?.[1] ?? "unknown";
    const orderId = url.match(/[?&]order_id=([^&]+)/)?.[1];
    const channel = orderId ? `${stream}:${decodeURIComponent(orderId)}` : stream;
    this.unsubscribe = mockBus.on(channel, (event, data) => this.dispatch(event, data));
    setTimeout(() => this.dispatch("open", undefined), 0);
  }

  addEventListener(type: string, fn: Listener) {
    let set = this.listeners.get(type);
    if (!set) this.listeners.set(type, (set = new Set()));
    set.add(fn);
  }

  removeEventListener(type: string, fn: Listener) {
    this.listeners.get(type)?.delete(fn);
  }

  removeAllEventListeners() {
    this.listeners.clear();
  }

  open() {}

  close() {
    this.unsubscribe();
    this.listeners.clear();
  }

  private dispatch(type: string, data: unknown) {
    const payload = { type, data: data === undefined ? null : JSON.stringify(data) };
    this.listeners.get(type)?.forEach((fn) => fn(payload));
  }
}

/** Use instead of `new EventSource(url)` so demo mode can swap in the mock. */
export function createEventSource(url: string): RNEventSource {
  if (!MOCK_API) return new RNEventSource(url);
  return new MockEventSource(url) as unknown as RNEventSource;
}
