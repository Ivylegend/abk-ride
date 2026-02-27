import { apiClient } from "../client";

export interface FileOut {
  id: number;
  key: string;
  alt_text?: string | null;
  url?: string | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
    has_next: boolean;
    has_previous: boolean;
    next_page: number | null;
    previous_page: number | null;
  };
}

// Upload File
export const uploadFile = (formData: FormData) =>
  apiClient.post("/api/v1/base/files", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

// List Files
export const listFiles = (params?: {
  folder?: string;
  page?: number;
  page_size?: number;
}) =>
  apiClient.get<PaginatedResponse<FileOut>>("/api/v1/base/files", { params });
