import type { CurrentUser } from "@/lib/actions/auth.actions";
import type { OrderBid, OrderRead, OrderStatus } from "@/lib/actions/orders.actions";
import type { RiderRead } from "@/lib/actions/riders.actions";
import { toLatLng } from "@/lib/geo";
import { artForVehicleType, getProduct, ServiceType } from "@/lib/vehicles";

/** The rider object can be a RiderRead (with .account) or a bare user. */
export const riderAccount = (r?: RiderRead | CurrentUser | null): CurrentUser | null => {
  if (!r) return null;
  return "account" in r && r.account ? r.account : (r as CurrentUser);
};

export const riderProfile = (r?: RiderRead | CurrentUser | null): RiderRead | null =>
  r && "account" in r ? (r as RiderRead) : null;

export const fullName = (u?: { first_name?: string; last_name?: string } | null, fallback = "") =>
  u ? `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || fallback : fallback;

export const pickupOf = (o: OrderRead) => toLatLng(o.pickup_lat, o.pickup_lng);
export const dropoffOf = (o: OrderRead) => toLatLng(o.dropoff_lat, o.dropoff_lng);

/**
 * Ride vs courier. Uses `service_type` when the backend sends it, otherwise
 * infers: ride orders are booked with the customer's own contact details.
 */
export const serviceOf = (o: OrderRead): ServiceType => {
  if (o.service_type) return o.service_type;
  const product = getProduct(o.product_id);
  if (product) return product.service;
  if (o.customer?.phone_number && o.recipient_phone === o.customer.phone_number) return "ride";
  if (o.customer?.email && o.recipient_email === o.customer.email) return "ride";
  return "courier";
};

export const orderArt = (o: OrderRead) => {
  const product = getProduct(o.product_id);
  if (product) return product.art;
  return artForVehicleType(o.vehicle_type ?? riderProfile(o.rider)?.vehicle_type);
};

export const orderAmount = (o: OrderRead) => Number(o.total_amount || o.delivery_fee || 0);

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  searching: "Finding rider",
  rider_assigned: "Rider assigned",
  accepted: "Rider on the way",
  picked_up: "Picked up",
  in_transit: "In transit",
  delivered: "Completed",
  cancelled: "Cancelled",
};

export const statusTone = (s: OrderStatus) =>
  s === "delivered"
    ? ("brand" as const)
    : s === "cancelled"
      ? ("danger" as const)
      : s === "searching" || s === "pending"
        ? ("amber" as const)
        : ("info" as const);

export const bidRider = (b: OrderBid) => riderAccount(b.rider as any);
export const bidRiderProfile = (b: OrderBid) => riderProfile(b.rider as any);
