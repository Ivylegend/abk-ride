import { apiClient } from "../client";

export interface NotificationFull {
  id: string;
  title: string;
  message: string;
  type?: "info" | "success" | "warning" | "error";
  channel?: "email" | "sms" | "push";
  is_read?: boolean;
  created_at: string;
}

export const getNotifications = (params?: {
  page?: number;
  page_size?: number;
}) => apiClient.get<NotificationFull[]>("/api/v1/notifications/", { params });

export const markNotificationAsRead = (notificationId: string) =>
  apiClient.patch<NotificationFull>(
    `/api/v1/notifications/${notificationId}/read`,
  );
