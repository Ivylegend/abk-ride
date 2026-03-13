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

export const getNotifications = async (params?: {
  page?: number;
  page_size?: number;
}): Promise<NotificationFull[]> => {
  const response = await apiClient.get<NotificationFull[]>(
    "/api/v1/notifications/",
    { params },
  );
  return response.data;
};

export const markNotificationAsRead = async (
  notificationId: string,
): Promise<NotificationFull> => {
  const response = await apiClient.patch<NotificationFull>(
    `/api/v1/notifications/${notificationId}/read`,
  );
  return response.data;
};

export const registerPushToken = async (
  token: string,
): Promise<{ message: string }> => {
  const response = await apiClient.post<{ message: string }>(
    "/api/v1/notifications/push-token",
    { token },
  );
  return response.data;
};
