import { ApiSuccessResponse } from "@/types";
import { apiClient } from "../client";

export type JobBidStatus = "pending" | "accepted" | "rejected";

export interface JobBidResponse {
  id: string;
  order_id: string;
  rider_id: string;
  bid_lat: string;
  bid_lng: string;
  status: JobBidStatus;
  created_at: string;
  updated_at: string;
}

// POST JOB BID
// Place a job bid on an order (rider). Uses rider's current location.
export const postJobBid = async (
  orderId: string,
): Promise<ApiSuccessResponse<JobBidResponse>> => {
  const response = await apiClient.post<ApiSuccessResponse<JobBidResponse>>(
    `/api/v1/job_bids/orders/${orderId}/bids`,
  );

  return response.data;
};
