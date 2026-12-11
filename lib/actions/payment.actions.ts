import { MOCK_API } from "@/lib/mock/config";
import { useAuthStore } from "@/store/auth-store";
import { apiClient } from "../client";

/**
 * Bank account name lookup. The backend calls Paystack with its secret key
 * (GET /api/v1/payments/resolve-account), so no secret ships in the app.
 */
export interface BankResolveResponse {
  status: boolean;
  message: string;
  data: {
    account_number: string;
    account_name: string;
    bank_id: number;
  };
}

export const resolveBankAccount = async (
  accountNumber: string,
  bankCode: string,
): Promise<BankResolveResponse> => {
  if (MOCK_API) {
    // Demo: any 10-digit number resolves to the signed-in user's name.
    await new Promise((r) => setTimeout(r, 700));
    if (!/^\d{10}$/.test(accountNumber)) throw new Error("Enter a valid 10-digit account number");
    const u = useAuthStore.getState().user;
    const name = `${u?.first_name ?? "ABK"} ${u?.last_name ?? "Rider"}`.toUpperCase();
    return { status: true, message: "Account number resolved", data: { account_number: accountNumber, account_name: name, bank_id: Number(bankCode) || 1 } };
  }
  const response = await apiClient.get<BankResolveResponse>("/api/v1/payments/resolve-account", {
    params: { account_number: accountNumber, bank_code: bankCode },
  });
  return response.data;
};
