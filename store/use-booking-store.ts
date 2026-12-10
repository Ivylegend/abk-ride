import type { OrderRead, PaymentMethod } from "@/lib/actions/orders.actions";
import { LatLng } from "@/lib/geo";
import { defaultProductFor, ProductId, ServiceType } from "@/lib/vehicles";
import { secureStorage } from "@/utils/storage/secure-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Customer booking flow:
 *
 *  IDLE ─▶ OPTIONS ─▶ PAYMENT ─▶ SEARCHING ─▶ (order assigned) ─▶ trip
 *   ▲  choose route   vehicle +   cash or      live bids, pick     tracked from
 *   │                 receiver    in-app       one → order          order.status
 *   └────────────────────────── reset / cancel / completed + rated
 */
export type BookingStep = "IDLE" | "OPTIONS" | "PAYMENT" | "SEARCHING" | "TRIP";

export interface Place {
  address: string;
  coordinate: LatLng;
}

export interface Receiver {
  name: string;
  phone: string;
  email: string;
  note: string;
}

export interface RecentPlace extends Place {
  id: string;
  title: string;
  subtitle: string;
}

const EMPTY_RECEIVER: Receiver = { name: "", phone: "", email: "", note: "" };

interface BookingState {
  serviceType: ServiceType;
  step: BookingStep;
  pickup: Place | null;
  dropoff: Place | null;
  productId: ProductId;
  paymentMethod: PaymentMethod | null;
  receiver: Receiver;
  activeOrderId: string | null;
  activeOrder: OrderRead | null;
  /** Order just completed, awaiting a rating. */
  ratingOrderId: string | null;
  recentPlaces: RecentPlace[];

  setServiceType: (s: ServiceType) => void;
  setStep: (s: BookingStep) => void;
  setPickup: (p: Place | null) => void;
  setDropoff: (p: Place | null) => void;
  swapStops: () => void;
  setProductId: (id: ProductId) => void;
  setPaymentMethod: (m: PaymentMethod | null) => void;
  setReceiver: (r: Partial<Receiver>) => void;
  setActiveOrder: (o: OrderRead | null) => void;
  setRatingOrderId: (id: string | null) => void;
  addRecentPlace: (p: Place) => void;
  /** Back to a clean home screen (keeps recents + current pickup). */
  reset: () => void;
}

export const useBookingStore = create<BookingState>()(
  persist(
    (set, get) => ({
      serviceType: "ride",
      step: "IDLE",
      pickup: null,
      dropoff: null,
      productId: "car",
      paymentMethod: null,
      receiver: EMPTY_RECEIVER,
      activeOrderId: null,
      activeOrder: null,
      ratingOrderId: null,
      recentPlaces: [],

      setServiceType: (serviceType) =>
        set({ serviceType, productId: defaultProductFor(serviceType) }),
      setStep: (step) => set({ step }),
      setPickup: (pickup) => set({ pickup }),
      setDropoff: (dropoff) => set({ dropoff }),
      swapStops: () => set((s) => ({ pickup: s.dropoff, dropoff: s.pickup })),
      setProductId: (productId) => set({ productId }),
      setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
      setReceiver: (r) => set((s) => ({ receiver: { ...s.receiver, ...r } })),
      setActiveOrder: (order) =>
        set({ activeOrder: order, activeOrderId: order?.id ?? null }),
      setRatingOrderId: (ratingOrderId) => set({ ratingOrderId }),

      addRecentPlace: (place) => {
        const parts = place.address.split(",");
        const title = parts[0].trim();
        const subtitle = parts.slice(1).join(",").trim();
        const recents = get().recentPlaces.filter((r) => r.title !== title);
        set({
          recentPlaces: [
            { ...place, id: `${Date.now()}`, title, subtitle },
            ...recents,
          ].slice(0, 6),
        });
      },

      reset: () =>
        set((s) => ({
          step: "IDLE",
          dropoff: null,
          paymentMethod: null,
          receiver: EMPTY_RECEIVER,
          activeOrder: null,
          activeOrderId: null,
          productId: defaultProductFor(s.serviceType),
        })),
    }),
    {
      name: "abk-booking",
      storage: createJSONStorage(() => ({
        getItem: (name) => secureStorage.getItem(name),
        setItem: (name, value) => secureStorage.setItem(name, value),
        removeItem: (name) => secureStorage.removeItem(name),
      })),
      // Persist just enough to resume an in-flight trip after a restart.
      partialize: (s) => ({
        recentPlaces: s.recentPlaces,
        activeOrderId: s.activeOrderId,
        serviceType: s.serviceType,
        ratingOrderId: s.ratingOrderId,
      }),
    },
  ),
);
