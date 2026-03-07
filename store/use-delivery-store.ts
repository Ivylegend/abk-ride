import { create } from "zustand";

interface Coords {
  lat: number;
  lng: number;
}

interface DeliveryState {
  pickup: string;
  dropoff: string;
  pickupCoords: Coords | null;
  dropoffCoords: Coords | null;
  setPickup: (val: string) => void;
  setDropoff: (val: string) => void;
  setPickupCoords: (coords: Coords | null) => void;
  setDropoffCoords: (coords: Coords | null) => void;
  clearDelivery: () => void;
}

export const useDeliveryStore = create<DeliveryState>((set) => ({
  pickup: "",
  dropoff: "",
  pickupCoords: null,
  dropoffCoords: null,
  setPickup: (val) => set({ pickup: val }),
  setDropoff: (val) => set({ dropoff: val }),
  setPickupCoords: (coords) => set({ pickupCoords: coords }),
  setDropoffCoords: (coords) => set({ dropoffCoords: coords }),
  clearDelivery: () =>
    set({
      pickup: "",
      dropoff: "",
      pickupCoords: null,
      dropoffCoords: null,
    }),
}));
