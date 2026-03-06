import { VehicleType } from "@/lib/actions/riders.actions";
import { create } from "zustand";

interface RiderOnboardingData {
  // Step 1: Personal + Legal (merged)
  vehicleType: VehicleType;
  nin: string;
  settlementBank: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;

  // Step 2: Vehicle Info
  vehiclePicture: string | null;
  licensePlate: string;
  vehicleColor: string;
  vehicleBrand: string;
  vehicleModel: string;
}

interface RiderOnboardingStore {
  data: RiderOnboardingData;
  updateData: (info: Partial<RiderOnboardingData>) => void;
  resetData: () => void;
}

const initialData: RiderOnboardingData = {
  vehicleType: "motorcycle",
  nin: "",
  settlementBank: "",
  bankCode: "",
  accountNumber: "",
  accountName: "",
  vehiclePicture: null,
  licensePlate: "",
  vehicleColor: "",
  vehicleBrand: "",
  vehicleModel: "",
};

export const useRiderOnboarding = create<RiderOnboardingStore>((set) => ({
  data: initialData,
  updateData: (info) =>
    set((state) => ({
      data: { ...state.data, ...info },
    })),
  resetData: () => set({ data: initialData }),
}));
