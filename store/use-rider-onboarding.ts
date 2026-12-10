import { VehicleType } from "@/lib/actions/riders.actions";
import { create } from "zustand";

interface RiderOnboardingData {
  vehicleType: VehicleType;
  nin: string;
  settlementBank: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  vehiclePicture: string | null;
  licensePlate: string;
  vehicleColor: string;
  vehicleBrand: string;
  vehicleModel: string;
  /** Profile already created on the backend (so later steps PATCH). */
  profileCreated: boolean;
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
  profileCreated: false,
};

export const useRiderOnboarding = create<RiderOnboardingStore>((set) => ({
  data: initialData,
  updateData: (info) => set((state) => ({ data: { ...state.data, ...info } })),
  resetData: () => set({ data: initialData }),
}));
