// orders.actions.ts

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

export interface OrderCreate {
  pickup: LocationInput;
  dropoff: LocationInput;
  receiver: ReceiverContact;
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
  rider?: CurrentUser;
}

export interface PreviewDeliveryPriceInput {
  pickup: {
    address: string;
    lat: number;
    lng: number;
  };
  dropoff: {
    address: string;
    lat: number;
    lng: number;
  };
}

export interface PreviewDeliveryPriceResponse {
  distance_km: number;
  delivery_fee: string;
  total_amount: string;
}

// create order
export const createOrder = async (data: OrderCreate): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>("/api/v1/orders", data);

  return response.data;
};

// get my orders
export const getMyOrders = async (
  page?: number,
  page_size?: number,
): Promise<OrderRead[]> => {
  const response = await apiClient.get<OrderRead[]>("/api/v1/orders", {
    params: { page, page_size },
  });

  return response.data;
};

// get order by id
export const getOrderById = async (id: UUID): Promise<OrderRead> => {
  const response = await apiClient.get<OrderRead>(`/api/v1/orders/${id}`);

  return response.data;
};

// list order bids
export const listOrderBids = async (order_id: UUID): Promise<OrderBid[]> => {
  const response = await apiClient.get<OrderBid[]>(
    `/api/v1/orders/${order_id}/bids`,
  );

  return response.data;
};

// accept order bid
export const acceptOrderBid = async (
  order_id: UUID,
  bid_id: UUID,
): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(
    `/api/v1/orders/${order_id}/bids/${bid_id}/accept`,
  );

  return response.data;
};

// activate order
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

// cancel order
// Cancel order. Only allowed when no payment has been made.
export const cancelOrder = async (order_id: UUID): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(
    `/api/v1/orders/${order_id}/cancel`,
  );

  return response.data;
};

// Post preview delivery price
export const previewDeliveryPrice = async (
  data: PreviewDeliveryPriceInput,
): Promise<PreviewDeliveryPriceResponse> => {
  const response = await apiClient.post<PreviewDeliveryPriceResponse>(
    "/api/v1/orders/preview-delivery-price",
    data,
  );

  return response.data;
};

// accept and activate order bid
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

// verify pickup otp and move to in transit
export const verifyPickupOtpAndInTransit = async (
  order_id: UUID,
  otp_code: string,
): Promise<OrderRead> => {
  const response = await apiClient.post<OrderRead>(
    `/api/v1/orders/${order_id}/verify-dropoff-otp-and-order-intransit`,
    { otp_code },
  );

  return response.data;
};

// verify dropoff otp and move to completed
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
