import { resolveBankAccount } from "@/lib/actions/payment.actions";
import { useQuery } from "@tanstack/react-query";

export type ResolveState = "idle" | "loading" | "ok" | "error" | "unavailable";

/** Looks up the account holder's name once a 10-digit number and bank are set. */
export function useBankResolve(accountNumber: string, bankCode: string) {
  const enabled = /^\d{10}$/.test(accountNumber) && !!bankCode;
  const q = useQuery({
    queryKey: ["bank-resolve", bankCode, accountNumber],
    queryFn: () => resolveBankAccount(accountNumber, bankCode),
    enabled,
    retry: false,
    staleTime: Infinity,
  });
  const unavailable = !!q.error && /not configured/i.test(String((q.error as Error)?.message));
  const accountName = enabled && q.data?.status ? q.data.data.account_name : "";
  const state: ResolveState = !enabled
    ? "idle"
    : q.isFetching
      ? "loading"
      : accountName
        ? "ok"
        : unavailable
          ? "unavailable"
          : q.isError || q.data
            ? "error"
            : "loading";
  return { state, accountName };
}
