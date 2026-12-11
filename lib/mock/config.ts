/**
 * Demo mode. While the backend isn't ready the whole app runs against an
 * in-app mock API with simulated riders, bids and trips.
 *
 * Set EXPO_PUBLIC_USE_MOCK_API=false in .env to talk to EXPO_PUBLIC_API_URL.
 */
export const MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK_API !== "false";

/** Simulated trips run faster than real time so a full ride takes ~1–2 min. */
export const SIM_SPEEDUP = 8;
