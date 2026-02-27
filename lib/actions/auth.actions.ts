import { apiClient } from "../client";

// =====================
// Types
// =====================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  first_name: string;
  last_name: string;
  state?: string | null;
  email?: string | null;
  phone_number?: string | null;
  password: string;
}

export interface EmailVerificationRequest {
  email: string;
  otp_code?: string | null;
}

export interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
  confirm_password: string;
}

export interface ResetPasswordRequest {
  email: string;
  new_password: string;
  confirm_password: string;
  otp_code?: string | null;
}

// =====================
// Actions
// =====================

export const login = (data: LoginRequest) =>
  apiClient.post("/api/v1/auth/login", data);

export const register = (data: RegisterRequest) =>
  apiClient.post("/api/v1/auth/register", data);

export const logout = () => apiClient.post("/api/v1/auth/logout");

export const getCurrentUser = () => apiClient.get("/api/v1/auth/current-user");

export const updateProfile = (data: Partial<RegisterRequest>) =>
  apiClient.patch("/api/v1/auth/update-profile", data);

export const sendOtp = (data: EmailVerificationRequest) =>
  apiClient.post("/api/v1/auth/send-otp", data);

export const verifyOtp = (data: EmailVerificationRequest) =>
  apiClient.post("/api/v1/auth/verify-otp", data);

export const changePassword = (data: ChangePasswordRequest) =>
  apiClient.post("/api/v1/auth/change-password", data);

export const forgotPassword = (email: string) =>
  apiClient.post("/api/v1/auth/forgot-password", { email });

export const verifyResetOtp = (data: EmailVerificationRequest) =>
  apiClient.post("/api/v1/auth/verify-reset-otp", data);

export const resetPassword = (data: ResetPasswordRequest) =>
  apiClient.post("/api/v1/auth/reset-password", data);
