// orders.actions.ts

import { ApiSuccessResponse } from "@/types";
import { apiClient } from "../client";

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
  customer_id: UUID;
  rider_id?: UUID;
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
  bid_lat: string;
  bid_lng: string;
  status: string;
  created_at: string;
  updated_at: string;
}

// create order
export const createOrder = async (
  data: OrderCreate,
): Promise<ApiSuccessResponse<OrderRead>> => {
  const response = await apiClient.post<ApiSuccessResponse<OrderRead>>(
    "/api/v1/orders",
    data,
  );

  return response.data;
};

// get my orders
export const getMyOrders = async (
  page?: number,
  page_size?: number,
): Promise<ApiSuccessResponse<OrderRead[]>> => {
  const response = await apiClient.get<ApiSuccessResponse<OrderRead[]>>(
    "/api/v1/orders",
    { params: { page, page_size } },
  );

  return response.data;
};

// get order by id
export const getOrderById = async (
  id: UUID,
): Promise<ApiSuccessResponse<OrderRead>> => {
  const response = await apiClient.get<ApiSuccessResponse<OrderRead>>(
    `/api/v1/orders/${id}`,
  );

  return response.data;
};

// list order bids
export const listOrderBids = async (
  order_id: UUID,
): Promise<ApiSuccessResponse<OrderBid[]>> => {
  const response = await apiClient.get<ApiSuccessResponse<OrderBid[]>>(
    `/api/v1/orders/${order_id}/bids`,
  );

  return response.data;
};

// accept order bid
export const acceptOrderBid = async (
  order_id: UUID,
  bid_id: UUID,
): Promise<ApiSuccessResponse<OrderRead>> => {
  const response = await apiClient.post<ApiSuccessResponse<OrderRead>>(
    `/api/v1/orders/${order_id}/bids/${bid_id}/accept`,
  );

  return response.data;
};

// activate order
export const activateOrder = async (
  order_id: UUID,
  data: OrderActivate,
): Promise<ApiSuccessResponse<OrderRead>> => {
  const response = await apiClient.patch<ApiSuccessResponse<OrderRead>>(
    `/api/v1/orders/${order_id}/activate`,
    data,
  );

  return response.data;
};

// cancel order
// Cancel order. Only allowed when no payment has been made.
export const cancelOrder = async (
  order_id: UUID,
): Promise<ApiSuccessResponse<OrderRead>> => {
  const response = await apiClient.post<ApiSuccessResponse<OrderRead>>(
    `/api/v1/orders/${order_id}/cancel`,
  );

  return response.data;
};
