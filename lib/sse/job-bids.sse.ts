import EventSource from "react-native-sse";
import { JobBidResponse } from "../actions/job-bids.actions";

let jobBidEventSource: EventSource | null = null;

// sse/job_bids?token={jwt_token}
// SSE endpoint for job bid events (new bids for client, accept/reject for rider). Requires token query parameter.

export const connectJobBidsSSE = (
  token: string,
  onJobBidUpdate: (bid: JobBidResponse) => void,
) => {
  const url = `${process.env.EXPO_PUBLIC_API_URL}/sse/job-bids?token=${token}`;

  jobBidEventSource = new EventSource(url);

  jobBidEventSource.addEventListener("open", () => {
    console.log("Job bids SSE connected");
  });

  jobBidEventSource.addEventListener("job_bid", (event: any) => {
    try {
      const data: JobBidResponse = JSON.parse(event.data);
      onJobBidUpdate(data);
    } catch (err) {
      console.error("JobBid parse error", err);
    }
  });

  jobBidEventSource.addEventListener("heartbeat", () => {
    console.log("JobBid heartbeat");
  });

  jobBidEventSource.addEventListener("error", (error: any) => {
    console.log("JobBid SSE error", error);
  });

  return jobBidEventSource;
};

export const disconnectJobBidsSSE = () => {
  jobBidEventSource?.close();
  jobBidEventSource = null;
};
