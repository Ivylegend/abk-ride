import type { PreviewDeliveryPriceResponse } from "@/lib/actions/orders.actions";
import { etaMinutes } from "@/lib/geo";
import type { Product } from "@/lib/vehicles";
import { roundFare } from "@/utils/formatting";

/** Campus fallback tariff (₦) when the price preview is unavailable. */
const FALLBACK_BASE = 300;
const FALLBACK_PER_KM = 120;

export interface Quote {
  amount: number;
  /** True when this is a local estimate, not a server quote. */
  estimated: boolean;
  etaMin: number | null;
}

/**
 * Average fare for one product. Preference order:
 *  1. per-product fare from the backend (`preview.fares[product.id]`)
 *  2. backend base fare × product multiplier
 *  3. local campus tariff × multiplier (flagged as estimated)
 */
export function quoteFor(
  product: Product,
  preview: PreviewDeliveryPriceResponse | null | undefined,
  distanceKm: number | null,
  durationMin?: number | null,
): Quote {
  const km = preview?.distance_km ?? distanceKm;
  const travel =
    durationMin != null
      ? Math.max(1, Math.round(durationMin * (26 / product.speedKmh)))
      : etaMinutes(km, product.speedKmh);

  const exact = preview?.fares?.[product.id];
  if (exact != null && Number.isFinite(Number(exact))) {
    return { amount: Number(exact), estimated: false, etaMin: travel };
  }

  const base = Number(preview?.total_amount || preview?.delivery_fee || 0);
  if (base > 0) {
    return { amount: roundFare(base * product.multiplier), estimated: false, etaMin: travel };
  }

  const fallback = FALLBACK_BASE + FALLBACK_PER_KM * (km ?? 2);
  return { amount: roundFare(fallback * product.multiplier), estimated: true, etaMin: travel };
}
