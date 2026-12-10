import axios from "axios";

/**
 * SECURITY: a Paystack *secret* key must never ship inside a mobile app —
 * anyone can extract it from the bundle. This used to be hard-coded here.
 * It now comes from the environment so it is out of source control, but the
 * real fix is a backend route (e.g. GET /api/v1/payments/resolve-account)
 * that calls Paystack server-side. Swap `resolveBankAccount` to call that
 * route as soon as it exists, then remove the env var.
 */
const PAYSTACK_SECRET_KEY = process.env.EXPO_PUBLIC_PAYSTACK_SECRET_KEY;

const paystackClient = axios.create({
  baseURL: "https://api.paystack.co",
  headers: {
    Authorization: `Bearer ${PAYSTACK_SECRET_KEY ?? ""}`,
    "Content-Type": "application/json",
  },
});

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
  if (!PAYSTACK_SECRET_KEY) {
    throw new Error(
      "Account name lookup is not configured. Add EXPO_PUBLIC_PAYSTACK_SECRET_KEY to .env (test only) or wire up the backend resolve endpoint.",
    );
  }
  const response = await paystackClient.get<BankResolveResponse>("/bank/resolve", {
    params: { account_number: accountNumber, bank_code: bankCode },
  });
  return response.data;
};
