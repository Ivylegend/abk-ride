import { secureStorage } from "@/utils/storage/secure-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type UserType = "customer" | "rider";

interface UserTypeState {
  userType: UserType;
  /** Role picked on the welcome screen before signing up ("I want to drive"). */
  intendedRole: UserType | null;
  /** Welcome carousel already shown on this device. */
  hasSeenWelcome: boolean;
  setUserType: (type: UserType) => void;
  toggleUserType: () => void;
  setIntendedRole: (role: UserType | null) => void;
  setHasSeenWelcome: (v: boolean) => void;
}

export const useUserType = create<UserTypeState>()(
  persist(
    (set) => ({
      userType: "customer",
      intendedRole: null,
      hasSeenWelcome: false,
      setUserType: (type) => set({ userType: type }),
      toggleUserType: () =>
        set((state) => ({
          userType: state.userType === "customer" ? "rider" : "customer",
        })),
      setIntendedRole: (intendedRole) => set({ intendedRole }),
      setHasSeenWelcome: (hasSeenWelcome) => set({ hasSeenWelcome }),
    }),
    {
      name: "abk-user-type",
      storage: createJSONStorage(() => ({
        getItem: (name) => secureStorage.getItem(name),
        setItem: (name, value) => secureStorage.setItem(name, value),
        removeItem: (name) => secureStorage.removeItem(name),
      })),
    },
  ),
);
