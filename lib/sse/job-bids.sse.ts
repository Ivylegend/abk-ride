import { sseUrl } from "../client";
import type EventSource from "react-native-sse";
import { createEventSource } from "@/lib/mock/event-source";
import { JobBidResponse } from "../actions/job-bids.actions";
import { OrderRead } from "../actions/orders.actions";

let jobBidEventSource: EventSource | null = null;

// sse/job_bids?token={jwt_token}
// SSE endpoint for job bid events (new bids for client, accept/reject for rider). Requires token query parameter.

export const connectJobBidsSSE = (
  token: string,
  onJobBidUpdate: (bid: JobBidResponse) => void,
  onBidAccepted?: (order: OrderRead) => void,
) => {
  const url = sseUrl("/sse/job_bids", { token });

  jobBidEventSource = createEventSource(url);

  jobBidEventSource.addEventListener("open" as any, () => {
    console.log("Job bids SSE: Connection opened");
  });

  jobBidEventSource.addEventListener("connected" as any, (event: any) => {
    console.log("Job bids SSE: Connection confirmed", event.data);
  });

  const handleJobBid = (event: any) => {
    try {
      if (!event.data) return;
      const data = JSON.parse(event.data);

      if (event.type === "bid_accepted" && data.order) {
        onBidAccepted?.(data.order as OrderRead);
      } else {
        onJobBidUpdate(data as JobBidResponse);
      }
    } catch (err) {
      console.error(
        `Job bids SSE: Failed to parse job bid data from '${event.type}'`,
        err,
      );
    }
  };

  jobBidEventSource.addEventListener("new_bid" as any, handleJobBid);
  jobBidEventSource.addEventListener("bid_accepted" as any, handleJobBid);
  jobBidEventSource.addEventListener("bid_rejected" as any, handleJobBid);
  jobBidEventSource.addEventListener("message" as any, handleJobBid);

  jobBidEventSource.addEventListener("heartbeat" as any, () => {
    console.log("Job bids SSE: Heartbeat received");
  });

  jobBidEventSource.addEventListener("error" as any, (error: any) => {
    console.log("Job bids SSE: Stream error", error);
  });

  return jobBidEventSource;
};

export const disconnectJobBidsSSE = () => {
  jobBidEventSource?.close();
  jobBidEventSource = null;
};
