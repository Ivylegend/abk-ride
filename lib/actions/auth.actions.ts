import { ApiSuccessResponse } from "@/types";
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

// =======================
// User Types
// =======================

export type UserRole = "regular" | "rider" | "admin";

export interface LoginUser {
  id: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  state?: string | null;
  is_rider?: boolean;
  email?: string | null;
  phone_number?: string | null;
  status: string;
  last_login_at: string;
  created_at: string;
  updated_at: string;
  image?: ImageData | null;
}

export interface ImageData {
  id: number;
  key: string;
  alt_text: string;
  url: string;
}

export interface CurrentUser {
  id: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  email?: string | null;
  status: string;
  created_at: string;
  state?: string | null;
  phone_number?: string | null;
  image?: ImageData | null;
}

export interface LoginResponseData {
  access: string;
  refresh: string;
  user: LoginUser;
}

export interface UpdateUserResponseData {
  id: string;
  role: string;
  first_name: string;
  last_name: string;
  state: string | null;
  email: string | null;
  phone_number: string | null;
  status: string;
  last_login_at: string;
  created_at: string;
  updated_at: string;
  image?: ImageData | null;
}

// =====================
// Actions
// =====================

export const login = async (
  data: LoginRequest,
): Promise<ApiSuccessResponse<LoginResponseData>> => {
  const response = await apiClient.post<ApiSuccessResponse<LoginResponseData>>(
    "/api/v1/auth/login",
    data,
  );

  return response.data;
};

export const register = (data: RegisterRequest) =>
  apiClient.post("/api/v1/auth/register", data);

export const logout = () => {
  const res = apiClient.post("/api/v1/auth/logout");
  return res;
};

export const getCurrentUser = async (): Promise<
  ApiSuccessResponse<CurrentUser>
> => {
  const response = await apiClient.get<ApiSuccessResponse<CurrentUser>>(
    "/api/v1/auth/current-user",
  );

  return response.data;
};

export const updateProfileImage = async (
  formData: FormData,
): Promise<ApiSuccessResponse<UpdateUserResponseData>> => {
  const response = await apiClient.patch<
    ApiSuccessResponse<UpdateUserResponseData>
  >("/api/v1/auth/update-user-image", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const updateProfile = async (data: Partial<RegisterRequest>) => {
  const response = await apiClient.patch("/api/v1/auth/update-profile", data);
  return response.data;
};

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
