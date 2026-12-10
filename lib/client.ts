/**
 * ABK Ride Axios API Client
 */

import { secureStorage } from "@/utils/storage/secure-storage";
import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
  isAxiosError,
} from "axios";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") || "https://api.prumpt.ng";

/** Build an authenticated SSE URL. */
export const sseUrl = (path: string, params: Record<string, string>) => {
  const qs = Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");
  return `${API_BASE_URL}${path}?${qs}`;
};

/** True when the server says the route does not exist (backend not ready). */
export const isNotImplemented = (error: unknown) =>
  isAxiosError(error) &&
  (error.response?.status === 404 || error.response?.status === 405 || error.response?.status === 501);

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// ============================
// REQUEST INTERCEPTOR
// ============================

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await secureStorage.getToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ============================
// RESPONSE INTERCEPTOR
// ============================

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Dynamic import to break dependency cycle
      const { useAuthStore } = await import("@/store/auth-store");
      await useAuthStore.getState().clearAuth();
    }
    return Promise.reject(error);
  },
);

// ============================
// TYPES
// ============================

export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  detail?: string;
}

export const getErrorMessage = (error: unknown): string => {
  if (isAxiosError(error)) {
    const data = error.response?.data as any;
    const message =
      data?.detail ||
      data?.message ||
      error.message ||
      "An unexpected error occurred";

    if (Array.isArray(message)) return message[0];
    return message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred";
};
