/**
 * Prumpt Auth Store
 */

import { secureStorage } from "@/utils/storage/secure-storage";
import { create } from "zustand";
import { getCurrentUser } from "@/lib/actions/auth.actions";

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  email?: string | null;
  phone_number?: string | null;
  state?: string | null;
  image_url?: string | null;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  setUser: (user: User | null) => void;
  setToken: (token: string) => Promise<void>;
  clearAuth: () => Promise<void>;
  initializeAuth: () => Promise<void>;
  loginSuccess: (token: string, user: User) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: (user) => {
    set({
      user,
      isAuthenticated: !!user,
    });
  },

  setToken: async (token) => {
    await secureStorage.setToken(token);
    set({ accessToken: token });
  },

  loginSuccess: async (token, user) => {
    await secureStorage.setToken(token);
    set({
      accessToken: token,
      user,
      isAuthenticated: true,
    });
  },

  clearAuth: async () => {
    await secureStorage.clearTokens();
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
    });
  },

  initializeAuth: async () => {
    try {
      set({ isLoading: true });

      const token = await secureStorage.getToken();

      if (!token) {
        set({ isAuthenticated: false });
        return;
      }

      set({ accessToken: token });

      try {
        const response = await getCurrentUser();
        set({
          user: response.data,
          isAuthenticated: true,
        });
      } catch (error) {
        await secureStorage.clearTokens();
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
        });
      }
    } finally {
      set({ isLoading: false });
    }
  },
}));
