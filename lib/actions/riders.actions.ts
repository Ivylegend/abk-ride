// riders.ts

import { ApiSuccessResponse } from "@/types";
import { apiClient } from "../client";
import { CurrentUser } from "./auth.actions";

export type KYCStatus = "pending" | "verified" | "rejected";

/**
 * Rider vehicle types. "bicycle" is kept only so older profiles still parse;
 * onboarding offers car, tricycle and motorcycle.
 */
export type VehicleType = "car" | "tricycle" | "motorcycle" | "bicycle";

export interface RiderDetail {
  id: string;
  account: CurrentUser;
  vehicle_type: VehicleType;
  plate_number: string | null;
  vehicle_brand: string | null;
  vehicle_model: string | null;
  vehicle_color: string | null;
  nin: string | null;
  kyc_status: KYCStatus;
  kyc_json_response: object | null;
  avg_rating: number;
  settlement_bank: string | null;
  account_number: string | null;
  subaccount_code: string | null;
  subaccount_id: number | null;
  transfer_recipient_code: string | null;
  total_jobs: number;
  total_amount: number;
  amount_in_escrow: number;
  total_profits: number;
  total_online_hours: number;
  total_delivery_distance: number;
  is_available: boolean;
  current_lat: number | null;
  current_lng: number | null;
  vehicle_image?: {
    id: number;
    key: string;
    alt_text: string;
    url: string;
  } | null;
  created_at: string;
  updated_at: string;
}

export interface RiderCreate {
  vehicle_type: VehicleType;
  nin: string | null;
  settlement_bank: string;
  account_number: string;
  plate_number?: string | null;
  vehicle_brand?: string;
  vehicle_model?: string;
  vehicle_color?: string;
}

export interface RiderUpdate {
  vehicle_type?: VehicleType;
  plate_number?: string | null;
  vehicle_brand?: string;
  vehicle_model?: string;
  vehicle_color?: string;
  nin?: string | null;
  settlement_bank?: string;
  account_number?: string;
}

export interface RiderLocationUpdate {
  is_available: boolean | null;
  current_lat: number | null;
  current_lng: number | null;
  heading?: number | null;
}

export interface RiderRead {
  id: string;
  account: CurrentUser;
  vehicle_type: VehicleType;
  plate_number: string | null;
  vehicle_brand: string | null;
  vehicle_model: string | null;
  vehicle_color: string | null;
  kyc_status: KYCStatus;
  avg_rating: number;
  is_available: boolean;
  current_lat: number | null;
  current_lng: number | null;
  /** Optional heading in degrees, if the backend relays it. */
  heading?: number | null;
  vehicle_image?: { url: string } | null;
  created_at: string;
  updated_at: string;
}

/** Rider profile is complete enough to start taking jobs. */
export const isRiderProfileComplete = (p?: Partial<RiderDetail> | null) =>
  !!p &&
  !!p.nin &&
  !!p.settlement_bank &&
  !!p.account_number &&
  !!p.plate_number &&
  !!p.vehicle_brand &&
  !!p.vehicle_model &&
  !!p.vehicle_color;

// get rider profile
export const getMyRiderProfile = async (): Promise<RiderDetail> => {
  const response = await apiClient.get<RiderDetail>("/api/v1/riders/me");

  return response.data;
};

// create rider profile
export const createRiderProfile = async (
  data: RiderCreate,
): Promise<ApiSuccessResponse<RiderRead>> => {
  const response = await apiClient.post<ApiSuccessResponse<RiderRead>>(
    "/api/v1/riders",
    data,
  );

  return response.data;
};

// update rider profile
export const updateRiderProfile = async (
  data: RiderUpdate,
): Promise<RiderDetail> => {
  const response = await apiClient.patch<RiderDetail>(
    "/api/v1/riders/me",
    data,
  );

  return response.data;
};

// update rider vehicle image
export const updateVehicleImage = async (
  formData: FormData,
): Promise<RiderDetail> => {
  const response = await apiClient.patch<RiderDetail>(
    "/api/v1/riders/me/vehicle-image",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data;
};

// patch my location
export const updateMyLocation = async (
  data: RiderLocationUpdate,
): Promise<RiderDetail> => {
  const response = await apiClient.patch<RiderDetail>(
    "/api/v1/riders/me/location",
    data,
  );

  return response.data;
};
