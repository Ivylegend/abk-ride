import { OrderRead } from "@/lib/actions/orders.actions";
import { create } from "zustand";

export type DeliveryStep =
  | "INPUT"
  | "READY"
  | "SEARCHING"
  | "FOUND"
  | "PAYMENT";

interface Coords {
  lat: number;
  lng: number;
}

interface DeliveryState {
  pickup: string;
  dropoff: string;
  pickupCoords: Coords | null;
  dropoffCoords: Coords | null;
  currentStep: DeliveryStep;
  activeOrder: OrderRead | null;
  setPickup: (val: string) => void;
  setDropoff: (val: string) => void;
  setPickupCoords: (coords: Coords | null) => void;
  setDropoffCoords: (coords: Coords | null) => void;
  setCurrentStep: (step: DeliveryStep) => void;
  setActiveOrder: (order: OrderRead | null) => void;
  clearDelivery: () => void;
}

export const useDeliveryStore = create<DeliveryState>((set) => ({
  pickup: "",
  dropoff: "",
  pickupCoords: null,
  dropoffCoords: null,
  currentStep: "INPUT",
  activeOrder: null,
  setPickup: (val) => set({ pickup: val }),
  setDropoff: (val) => set({ dropoff: val }),
  setPickupCoords: (coords) => set({ pickupCoords: coords }),
  setDropoffCoords: (coords) => set({ dropoffCoords: coords }),
  setCurrentStep: (step) => set({ currentStep: step }),
  setActiveOrder: (order) => set({ activeOrder: order }),
  clearDelivery: () =>
    set({
      pickup: "",
      dropoff: "",
      pickupCoords: null,
      dropoffCoords: null,
      currentStep: "INPUT",
      activeOrder: null,
    }),
}));
