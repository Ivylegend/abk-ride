import { create } from "zustand";

interface RiderOnboardingData {
  personalPicture: string | null;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  ninPicture: string | null;
  ninNumber: string;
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
  personalPicture: null,
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  ninPicture: null,
  ninNumber: "",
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
