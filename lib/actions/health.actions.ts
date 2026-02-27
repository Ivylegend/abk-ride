import { apiClient } from "../client";

export const healthCheck = () => apiClient.get("/api/v1/health");
