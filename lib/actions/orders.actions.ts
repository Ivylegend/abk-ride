// orders.actions.ts
//
// Endpoints marked [NEW] follow the contract in docs/ride-courier-endpoints.md
// and need the matching backend route; the UI handles a 404 from them
// gracefully.

import type { ProductId, RiderVehicleType, ServiceType } from "@/lib/vehicles";
import { apiClient } from "../client";
import { CurrentUser } from "./auth.actions";
import { RiderRead } from "./riders.actions";

export type UUID = string;

export interface LocationInput {
  address: string;
  lat: number;
  lng: number;
}

export type PaymentMethod = "cash_on_delivery" | "paystack";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type ReceiverContact = {
  recipient_name?: string;
  recipient_phone: string;
  recipient_email: string;
};

export type OrderStatus =
  | "pending"
  | "searching"
  | "rider_assigned"
  | "accepted"
  | "picked_up"
  | "in_transit"
  | "delivered"
  | "cancelled";

export const ACTIVE_STATUSES: OrderStatus[] = [
  "searching",
  "rider_assigned",
  "accepted",
  "picked_up",
  "in_transit",
];
export const ASSIGNED_STATUSES: OrderStatus[] = ["rider_assigned", "accepted"];
export const ON_TRIP_STATUSES: OrderStatus[] = ["picked_up", "in_transit"];
export const isActiveStatus = (s?: string | null) =>
  !!s && (ACTIVE_STATUSES as string[]).includes(s);

export interface OrderCreate {
  pickup: LocationInput;
  dropoff: LocationInput;
  receiver: ReceiverContact;
  /** [NEW] fields: ignored by the current backend, required for full flow. */
  service_type?: ServiceType;
  product_id?: ProductId;
  vehicle_type?: RiderVehicleType;
  payment_method?: PaymentMethod;
  package_note?: string;
}

export interface OrderActivate {
  payment_method: PaymentMethod;
}

export interface OrderRead {
  id: UUID;
  customer?: CurrentUser;
  rider?: RiderRead | CurrentUser;
  pickup_address: string;
  pickup_lat: string;
  pickup_lng: string;
  dropoff_address: string;
  dropoff_lat: string;
  dropoff_lng: string;
  recipient_name?: string | null;
  recipient_phone: string;
  recipient_email: string | null;
  status: OrderStatus;
  payment_method: PaymentMethod | null;
  payment_status: PaymentStatus;
  delivery_fee: string | null;
  total_amount: string | null;
  paystack_reference: string | null;
  paystack_authorization_url: string | null;
  requested_at: string;
  accepted_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  // Optional fields the UI uses when the backend provides them.
  service_type?: ServiceType | null;
  product_id?: ProductId | null;
  vehicle_type?: RiderVehicleType | null;
  distance_km?: number | null;
  pickup_otp?: string | null;
  rating?: number | null;
  package_note?: string | null;
}

export interface OrderBid {
  id: UUID;
  order_id: UUID;
  rider_id: UUID;
  bid_lat: string | number;
  bid_lng: string | number;
  status: string;
  created_at: string;
  updated_at?: string;
  rider?: CurrentUser | RiderRead;
  /** Optional, when the backend includes rider/vehicle details on bids. */
  amount?: string | number | null;
  eta_minutes?: number | null;
  vehicle_type?: RiderVehicleType | null;
  avg_rating?: number | null;
}

export interface PreviewDeliveryPriceInput {
  pickup: LocationInput;
  dropoff: LocationInput;
  service_type?: ServiceType;
}

export interface PreviewDeliveryPriceResponse {
  distance_km: number;
  delivery_fee: string;
  total_amount: string;
  /** Optional per-product fares (e.g. { car: "2500", keke: "1800" }). */
  fares?: Partial<Record<ProductId, string | number>>;
  duration_minutes?: number;
}

// --- Orders -----------------------------------------------------------

export const createOrder = async (data: OrderCreate): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>("/api/v1/orders", data);
  return response.data;
};

export const getMyOrders = async (
  page?: number,
  page_size?: number,
): Promise<OrderRead[]> => {
  const response = await apiClient.get<OrderRead[] | { items: OrderRead[] }>(
    "/api/v1/orders",
    { params: { page, page_size } },
  );
  const data = response.data as any;
  return Array.isArray(data) ? data : (data?.items ?? []);
};

export const getOrderById = async (id: UUID): Promise<OrderRead> => {
  const response = await apiClient.get<OrderRead>(`/api/v1/orders/${id}`);
  return response.data;
};

export const listOrderBids = async (order_id: UUID): Promise<OrderBid[]> => {
  const response = await apiClient.get<OrderBid[]>(`/api/v1/orders/${order_id}/bids`);
  return response.data;
};

export const acceptOrderBid = async (order_id: UUID, bid_id: UUID): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(
    `/api/v1/orders/${order_id}/bids/${bid_id}/accept`,
  );
  return response.data;
};

export const activateOrder = async (
  order_id: UUID,
  data: OrderActivate,
): Promise<OrderRead> => {
  const response = await apiClient.patch<OrderRead>(
    `/api/v1/orders/${order_id}/activate`,
    data,
  );
  return response.data;
};

/** Cancel order. Only allowed when no payment has been made. */
export const cancelOrder = async (order_id: UUID): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(`/api/v1/orders/${order_id}/cancel`);
  return response.data;
};

export const previewDeliveryPrice = async (
  data: PreviewDeliveryPriceInput,
): Promise<PreviewDeliveryPriceResponse> => {
  const response = await apiClient.post<PreviewDeliveryPriceResponse>(
    "/api/v1/orders/preview-delivery-price",
    data,
  );
  return response.data;
};

/** Accept a bid and lock in payment. Bidding stops for the order. */
export const acceptAndActivateOrderBid = async (
  order_id: UUID,
  bid_id: UUID,
  data: OrderActivate,
): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(
    `/api/v1/orders/${order_id}/bids/${bid_id}/accept-and-activate`,
    data,
  );
  return response.data;
};

// --- Courier lifecycle (OTP) -----------------------------------------

/** Courier: rider verifies the sender's pickup code → in transit. */
export const verifyPickupOtpAndInTransit = async (
  order_id: UUID,
  otp_code: string,
): Promise<OrderRead> => {
  // NOTE: path name matches the existing backend route.
  const response = await apiClient.post<OrderRead>(
    `/api/v1/orders/${order_id}/verify-dropoff-otp-and-order-intransit`,
    { otp_code },
  );
  return response.data;
};

/** Courier: rider verifies the receiver's dropoff code → delivered. */
export const verifyDropoffOtpAndCompleted = async (
  order_id: UUID,
  otp_code: string,
): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(
    `/api/v1/orders/${order_id}/verify-dropoff-otp-and-order-completed`,
    { otp_code },
  );
  return response.data;
};

// --- Ride lifecycle [NEW] --------------------------------------------

/** Ride: rider tells the customer they've arrived at pickup. */
export const arriveAtPickup = async (order_id: UUID): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(`/api/v1/orders/${order_id}/arrive-pickup`);
  return response.data;
};

/** Ride: rider confirms the customer is on board → in transit. */
export const startTrip = async (order_id: UUID): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(`/api/v1/orders/${order_id}/start-trip`);
  return response.data;
};

/** Ride: rider ends the trip at the destination → delivered. */
export const completeTrip = async (order_id: UUID): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(`/api/v1/orders/${order_id}/complete-trip`);
  return response.data;
};

// --- Ratings & feedback [NEW] ----------------------------------------

export interface RateOrderInput {
  rating: number;
  comment?: string;
  tags?: string[];
}

export const rateOrder = async (order_id: UUID, data: RateOrderInput) => {
  const response = await apiClient.post(`/api/v1/orders/${order_id}/rate`, data);
  return response.data;
};
