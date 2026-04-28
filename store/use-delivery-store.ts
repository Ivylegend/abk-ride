import { OrderRead } from "@/lib/actions/orders.actions";
import { secureStorage } from "@/utils/storage/secure-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type DeliveryStep =
  | "INPUT"
  | "READY"
  | "SEARCHING"
  | "FOUND"
  | "PAYMENT";

export type ServiceType = "ride" | "courier";

interface Coords {
  lat: number;
  lng: number;
}

interface DeliveryState {
  serviceType: ServiceType;
  pickup: string;
  dropoff: string;
  pickupCoords: Coords | null;
  dropoffCoords: Coords | null;
  currentStep: DeliveryStep;
  activeOrder: OrderRead | null;
  recentLocations: RecentLocation[];
  setPickup: (val: string) => void;
  setDropoff: (val: string) => void;
  setServiceType: (serviceType: ServiceType) => void;
  setPickupCoords: (coords: Coords | null) => void;
  setDropoffCoords: (coords: Coords | null) => void;
  setCurrentStep: (step: DeliveryStep) => void;
  setActiveOrder: (order: OrderRead | null) => void;
  showTrackNotification: boolean;
  setShowTrackNotification: (val: boolean) => void;
  addRecentLocation: (name: string, lat: number, lng: number) => void;
  clearDelivery: () => void;
}

interface RecentLocation {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
}

export const useDeliveryStore = create<DeliveryState>()(
  persist(
    (set, get) => ({
      serviceType: "ride",
      pickup: "",
      dropoff: "",
      pickupCoords: null,
      dropoffCoords: null,
      currentStep: "INPUT",
      activeOrder: null,
      recentLocations: [],
      showTrackNotification: false,
      setServiceType: (serviceType) => set({ serviceType }),
      setPickup: (val) => set({ pickup: val }),
      setDropoff: (val) => set({ dropoff: val }),
      setPickupCoords: (coords) => set({ pickupCoords: coords }),
      setDropoffCoords: (coords) => set({ dropoffCoords: coords }),
      setCurrentStep: (step) => set({ currentStep: step }),
      setActiveOrder: (order: OrderRead | null) => set({ activeOrder: order }),
      setShowTrackNotification: (val) => set({ showTrackNotification: val }),
      addRecentLocation: (name, lat, lng) => {
        const currentRecents = get().recentLocations;

        // Try to separate name and area for display
        const parts = name.split(",");
        const displayName = parts[0].trim();
        const displayArea =
          parts.length > 1 ? parts.slice(1).join(",").trim() : "Lagos, Nigeria";

        // Filter out if already exists (by name) to move it to top
        const filtered = currentRecents.filter(
          (loc) => loc.name !== displayName,
        );

        const newLoc: RecentLocation = {
          id: Date.now().toString(),
          name: displayName,
          area: displayArea,
          lat,
          lng,
        };

        // Prepend and take last 3
        const updated = [newLoc, ...filtered].slice(0, 3);
        set({ recentLocations: updated });
      },
      clearDelivery: () =>
        set({
          serviceType: "ride",
          pickup: "",
          dropoff: "",
          pickupCoords: null,
          dropoffCoords: null,
          currentStep: "INPUT",
          activeOrder: null,
        }),
    }),
    {
      name: "delivery-storage",
      storage: createJSONStorage(() => ({
        getItem: (name) => secureStorage.getItem(name),
        setItem: (name, value) => secureStorage.setItem(name, value),
        removeItem: (name) => secureStorage.removeItem(name),
      })),
      partialize: (state) => ({
        recentLocations: state.recentLocations,
      }),
    },
  ),
);
