import { create } from "zustand";

export type UserType = "customer" | "rider";

interface UserTypeState {
  userType: UserType;
  setUserType: (type: UserType) => void;
  toggleUserType: () => void;
}

export const useUserType = create<UserTypeState>((set) => ({
  userType: "customer",
  setUserType: (type) => set({ userType: type }),
  toggleUserType: () =>
    set((state) => ({
      userType: state.userType === "customer" ? "rider" : "customer",
    })),
}));
