import { apiClient } from "../client";
import { CurrentUser } from "./auth.actions";
import { OrderRead } from "./orders.actions";

export type JobBidStatus = "pending" | "accepted" | "rejected";

export interface JobBidResponse {
  id: string;
  order_id: string;
  rider_id: string;
  bid_lat: string | number;
  bid_lng: string | number;
  status: JobBidStatus;
  created_at: string;
  updated_at?: string;
  rider?: CurrentUser;
  order?: OrderRead;
}

// POST JOB BID
// Place a job bid on an order (rider). Uses rider's current location.
export const postJobBid = async (orderId: string): Promise<JobBidResponse> => {
  const response = await apiClient.post<JobBidResponse>(
    `/api/v1/job_bids/orders/${orderId}/bids`,
  );

  return response.data;
};
