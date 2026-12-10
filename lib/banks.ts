import banksData from "@/constants/banks.json";

/** Nigerian banks for Select inputs (deduped by code, sorted by name). */
export const BANK_OPTIONS = (() => {
  const seen = new Set<string>();
  return banksData.data
    .filter((b) => b.code && !seen.has(b.code) && !!seen.add(b.code))
    .map((b) => ({ label: b.name, value: b.code }))
    .sort((a, b) => a.label.localeCompare(b.label));
})();

export const bankName = (code?: string | null) =>
  BANK_OPTIONS.find((b) => b.value === code)?.label ?? "";
