/**
 * Formatting utilities.
 */

export const formatDate = (date: string | Date): string =>
  new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const formatTime = (date?: string | Date | null): string => {
  if (!date) return "--:--";
  return new Date(date).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDateTime = (date: string | Date): string =>
  `${formatDate(date)} · ${formatTime(date)}`;

export const formatNumber = (num: number, decimals: number = 2): string =>
  num.toFixed(decimals);

/** Naira, no decimals: ₦2,450 */
export const formatNaira = (amount?: number | string | null): string => {
  const n = Number(amount ?? 0);
  if (!Number.isFinite(n)) return "₦0";
  return `₦${Math.round(n).toLocaleString("en-NG")}`;
};

/** @deprecated use formatNaira */
export const formatCurrency = formatNaira;

/** Round a fare to the nearest ₦50, as riders quote in cash. */
export const roundFare = (n: number) => Math.max(50, Math.round(n / 50) * 50);

export const formatDateHeader = (date?: Date): string => {
  const d = date || new Date();
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  return `${months[d.getMonth()]} ${d.getDate().toString().padStart(2, "0")}, ${d.getFullYear()}`;
};

export const relativeTime = (date?: string | null) => {
  if (!date) return "";
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  return formatDate(date);
};

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

export const titleCase = (s?: string | null) =>
  (s || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
