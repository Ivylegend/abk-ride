/**
 * ABK Ride Axios API Client
 */

import { mockAdapter } from "@/lib/mock/adapter";
import { MOCK_API } from "@/lib/mock/config";
import { secureStorage } from "@/utils/storage/secure-storage";
import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
  isAxiosError,
} from "axios";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") || "http://abkride-api-r9qino-09194e-189-105-50-11.sslip.io";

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
  // Demo mode: answer every request in-app with simulated data.
  ...(MOCK_API ? { adapter: mockAdapter } : {}),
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
