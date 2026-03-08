// report.actions.ts

import { apiClient } from "../client";

export type UUID = string;

export interface ContactCreate {
  full_name: string;
  email: string;
  description: string;
}

export interface ContactRead {
  message: string;
}

// create report
// Sends an email to info@prumpt.ng
export const createReport = async (
  data: ContactCreate,
): Promise<ContactRead> => {
  const response = await apiClient.post<ContactRead>("/api/v1/contact/", data);

  return response.data;
};
