import { apiClient } from "../client";

export type NotificationChannel = "email" | "sms" | "push";

export type NotificationType = "info" | "success" | "warning" | "error";

export interface NotificationFull {
  id: string;

  type?: NotificationType;

  channel?: NotificationChannel;

  title: string;

  message: string;

  action_url?: string | null;

  is_read?: boolean;

  sent_at?: string | null;

  read_at?: string | null;

  created_at: string;

  updated_at?: string | null;
}

export const getNotifications = (params?: {
  page?: number;
  page_size?: number;
}) => apiClient.get<NotificationFull[]>("/api/v1/notifications/", { params });

export const markNotificationAsRead = (notificationId: string) =>
  apiClient.patch<NotificationFull>(
    `/api/v1/notifications/${notificationId}/read`,
  );
