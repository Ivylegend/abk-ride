import axios from "axios";

const PAYSTACK_SECRET_KEY = "sk_test_23d167cd3d6ecb0f314d7072a3153b73a010ac60";

const paystackClient = axios.create({
  baseURL: "https://api.paystack.co",
  headers: {
    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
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
  const response = await paystackClient.get<BankResolveResponse>(
    `/bank/resolve?account_number=${accountNumber}&bank_code=${bankCode}`,
  );
  return response.data;
};
