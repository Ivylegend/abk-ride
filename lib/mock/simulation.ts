/**
 * Demo-mode simulation: riders bidding on your requests, the chosen rider
 * driving to you and on to the destination, and (in driver mode) a feed of
 * nearby requests from simulated customers.
 */
import type { ChatMessage } from "@/lib/actions/chat.actions";
import type { NotificationFull } from "@/lib/actions/notifications.actions";
import type { OrderBid, OrderRead } from "@/lib/actions/orders.actions";
import type { RiderRead } from "@/lib/actions/riders.actions";
import { LatLng, toLatLng } from "@/lib/geo";
import { getProduct, PRODUCTS, ProductId } from "@/lib/vehicles";
import { roundFare } from "@/utils/formatting";
import { CH, mockBus } from "./bus";
import { SIM_SPEEDUP } from "./config";
import {
  code,
  db,
  fakeCustomer,
  fakeRider,
  MockAccount,
  now,
  pick,
  rand,
  riderReadOf,
  saveAccount,
  touch,
  uid,
} from "./db";
import { mockPlaces } from "./places";
import { mockPath, offset, pathKm, pointAlong } from "./routes";

// ------------------------------------------------------------- helpers
const timers = new Map<string, ReturnType<typeof setTimeout>[]>();
const later = (key: string, ms: number, fn: () => void) => {
  const t = setTimeout(fn, ms);
  timers.set(key, [...(timers.get(key) ?? []), t]);
};
export const stopOrderSim = (orderId: string) => {
  (timers.get(orderId) ?? []).forEach((t) => {
    clearTimeout(t);
    clearInterval(t);
  });
  timers.delete(orderId);
};

export const emitOrder = (o: OrderRead, event = "order") => mockBus.emit(CH.orders, event, o);

export function notify(title: string, message: string, action_url?: string) {
  const n: NotificationFull = {
    id: uid("ntf"),
    type: "info",
    channel: "push",
    title,
    message,
    action_url: action_url ?? null,
    is_read: false,
    created_at: now(),
  };
  db.notifications.unshift(n);
  mockBus.emit(CH.notifications, "notification", n);
}

/** Base fare for a route; products scale it by their multiplier. */
export function faresFor(pickup: LatLng, dropoff: LatLng) {
  const km = pathKm(mockPath(pickup, dropoff));
  const base = 350 + 150 * km;
  const fares = Object.fromEntries(
    PRODUCTS.map((p) => [p.id, roundFare(base * p.multiplier)]),
  ) as Record<ProductId, number>;
  return { km, base: roundFare(base), fares, minutes: Math.max(2, Math.round((km / 26) * 60)) };
}

const vehicleFor = (o: OrderRead) => {
  const t = o.vehicle_type ?? getProduct(o.product_id)?.vehicleType ?? "motorcycle";
  return t === "car" || t === "tricycle" ? t : "motorcycle";
};
const speedFor = (o: OrderRead) => getProduct(o.product_id)?.speedKmh ?? 26;

// -------------------------------------------------- customer: bids
export function startBidding(orderId: string) {
  const delays = [2500, 5500, 9000, 14000];
  delays.forEach((ms, i) =>
    later(orderId, ms, () => {
      const o = db.orders.get(orderId);
      if (!o || o.status !== "searching") return;
      const pickup = toLatLng(o.pickup_lat, o.pickup_lng)!;
      const at = offset(pickup, rand(0.5, 2.2), rand(0, 360));
      const rider = fakeRider(vehicleFor(o), at.latitude, at.longitude, o.product_id === "luxury");
      const fare = Number(o.total_amount || 0);
      const km = pathKm(mockPath(at, pickup));
      const bid: OrderBid = {
        id: uid("bid"),
        order_id: orderId,
        rider_id: rider.id,
        bid_lat: at.latitude,
        bid_lng: at.longitude,
        status: "pending",
        created_at: now(),
        rider,
        amount: i === 0 ? fare : roundFare(fare * pick([0.95, 1, 1.05, 1.1])),
        eta_minutes: Math.max(1, Math.round((km / speedFor(o)) * 60)),
        vehicle_type: rider.vehicle_type as OrderBid["vehicle_type"],
        avg_rating: rider.avg_rating,
      };
      db.bids.set(orderId, [...(db.bids.get(orderId) ?? []), bid]);
      mockBus.emit(CH.jobBids, "new_bid", bid);
    }),
  );
}

// ------------------------------------- customer: simulated rider trip
function drive(
  orderId: string,
  from: LatLng,
  to: LatLng,
  onArrive: () => void,
) {
  const path = mockPath(from, to);
  let km = 0;
  const step = () => {
    const o = db.orders.get(orderId);
    if (!o || o.status === "cancelled" || !o.rider) return;
    km += (speedFor(o) * SIM_SPEEDUP) / 3600;
    const { coord, heading, done } = pointAlong(path, km);
    const rider: RiderRead = {
      ...(o.rider as RiderRead),
      current_lat: coord.latitude,
      current_lng: coord.longitude,
      heading,
      updated_at: now(),
    };
    db.orders.set(orderId, { ...o, rider });
    mockBus.emit(CH.riderLocation(orderId), "rider_update", rider);
    if (done) onArrive();
    else later(orderId, 1000, step);
  };
  later(orderId, 1000, step);
}

export function startSimulatedTrip(orderId: string) {
  const o = db.orders.get(orderId);
  if (!o?.rider) return;
  const r = o.rider as RiderRead;
  const pickup = toLatLng(o.pickup_lat, o.pickup_lng)!;
  const dropoff = toLatLng(o.dropoff_lat, o.dropoff_lng)!;
  const start = toLatLng(r.current_lat, r.current_lng) ?? offset(pickup, 1, 45);
  const isRide = getProduct(o.product_id)?.service === "ride";
  const name = r.account?.first_name ?? "Your rider";

  drive(orderId, start, pickup, () => {
    const atPickup = touch(db.orders.get(orderId)!, { status: "accepted" });
    emitOrder(atPickup);
    notify(`${name} has arrived`, isRide ? "Your rider is waiting at the pickup point." : "Your rider is at the pickup point. Share the pickup code.");
    later(orderId, 9000, () => {
      const cur = db.orders.get(orderId);
      if (!cur || cur.status === "cancelled") return;
      const moving = touch(cur, { status: "in_transit", picked_up_at: now() });
      emitOrder(moving);
      drive(orderId, pickup, dropoff, () => {
        const done = touch(db.orders.get(orderId)!, {
          status: "delivered",
          delivered_at: now(),
          payment_status: "paid",
        });
        emitOrder(done);
        notify(isRide ? "You’ve arrived" : "Package delivered", isRide ? "Thanks for riding with ABK Ride." : "Your package was delivered.");
        stopOrderSim(orderId);
      });
    });
  });
}

// ------------------------------------------- driver: request feed
let feed: ReturnType<typeof setTimeout> | null = null;
let feedAccount: MockAccount | null = null;
const feedOrders = new Set<string>();

const productFor = (vehicle: string): ProductId[] =>
  vehicle === "car"
    ? ["car", "car", "luxury", "courier_car"]
    : vehicle === "tricycle"
      ? ["keke", "keke", "courier_keke"]
      : ["bike", "bike", "courier_bike"];

function spawnRequest() {
  const acc = feedAccount;
  const r = acc?.rider;
  const here = toLatLng(r?.current_lat, r?.current_lng);
  if (!acc || !r || !here) return;
  const open = [...feedOrders].filter((id) => db.orders.get(id)?.status === "searching");
  if (open.length >= 3) return;

  const places = mockPlaces(here);
  const from = pick(places);
  let to = pick(places);
  while (to.id === from.id) to = pick(places);
  // Pickups close to the rider so the job queue looks local.
  const pickup = offset(here, rand(0.3, 1.4), rand(0, 360));
  const productId = pick(productFor(r.vehicle_type));
  const product = getProduct(productId)!;
  const { km, fares } = faresFor(pickup, to.coordinate);
  const customer = fakeCustomer();
  const isRide = product.service === "ride";
  const id = uid("order");
  const order: OrderRead = {
    id,
    customer,
    pickup_address: from.address,
    pickup_lat: String(pickup.latitude),
    pickup_lng: String(pickup.longitude),
    dropoff_address: to.address,
    dropoff_lat: String(to.coordinate.latitude),
    dropoff_lng: String(to.coordinate.longitude),
    recipient_name: isRide ? `${customer.first_name} ${customer.last_name}` : `${pick(["Kemi", "Joy", "Sani", "Peter"])} ${pick(["Ade", "Obi", "Musa"])}`,
    recipient_phone: isRide ? customer.phone_number! : `090${code(8)}`,
    recipient_email: customer.email ?? null,
    status: "searching",
    payment_method: pick(["cash_on_delivery", "paystack"]),
    payment_status: "pending",
    delivery_fee: String(fares[productId]),
    total_amount: String(fares[productId]),
    paystack_reference: null,
    paystack_authorization_url: null,
    requested_at: now(),
    accepted_at: null,
    picked_up_at: null,
    delivered_at: null,
    cancelled_at: null,
    created_at: now(),
    updated_at: now(),
    service_type: product.service,
    product_id: productId,
    vehicle_type: product.vehicleType,
    distance_km: Math.round(km * 10) / 10,
    package_note: isRide ? null : pick(["Small parcel, handle with care", "Documents in an envelope", "Food pack, keep upright", null]),
  };
  db.orders.set(id, order);
  feedOrders.add(id);
  emitOrder(order, "new_order");

  // Unanswered requests get picked up by another rider after a while.
  later(id, 75000, () => {
    const cur = db.orders.get(id);
    if (cur?.status !== "searching") return;
    emitOrder(touch(cur, { status: "rider_assigned", rider: fakeRider(product.vehicleType, pickup.latitude, pickup.longitude) }));
  });
}

export function ensureRequestFeed(acc: MockAccount) {
  feedAccount = acc;
  if (feed) return;
  const loop = (ms: number) => {
    feed = setTimeout(() => {
      spawnRequest();
      loop(rand(9000, 16000));
    }, ms);
  };
  loop(2500);
}

export function stopRequestFeed() {
  if (feed) clearTimeout(feed);
  feed = null;
}

/** The simulated customer picks (or passes on) the rider's offer. */
export function answerRiderBid(orderId: string, bid: OrderBid, acc: MockAccount) {
  later(orderId, rand(2500, 5000), () => {
    const o = db.orders.get(orderId);
    if (!o || o.status !== "searching" || !acc.rider) return;
    if (Math.random() < 0.85) {
      const accepted = touch(o, {
        status: "rider_assigned",
        rider: riderReadOf(acc.rider),
        accepted_at: now(),
        pickup_otp: getProduct(o.product_id)?.service === "courier" ? code(4) : null,
      });
      mockBus.emit(CH.jobBids, "bid_accepted", { ...bid, status: "accepted", order: accepted });
      emitOrder(accepted);
      notify("Offer accepted", `${o.customer?.first_name ?? "The customer"} picked you. Head to the pickup.`);
    } else {
      const taken = touch(o, {
        status: "rider_assigned",
        rider: fakeRider(vehicleFor(o), Number(o.pickup_lat), Number(o.pickup_lng)),
      });
      emitOrder(taken);
      mockBus.emit(CH.jobBids, "bid_rejected", { ...bid, status: "rejected" });
    }
  });
}

/** Rider finished a job: bump the stats on the profile. */
export async function creditRider(acc: MockAccount, o: OrderRead) {
  if (!acc.rider) return;
  const amount = Number(o.total_amount || 0);
  acc.rider = {
    ...acc.rider,
    total_jobs: acc.rider.total_jobs + 1,
    total_amount: acc.rider.total_amount + amount,
    total_profits: acc.rider.total_profits + Math.round(amount * 0.85),
    total_delivery_distance: acc.rider.total_delivery_distance + Math.round(o.distance_km ?? 2),
  };
  await saveAccount(acc);
}

// ------------------------------------------------------------- chat
const RIDER_REPLIES = ["On my way 👍", "I’m close, about 2 minutes.", "Okay, noted.", "I’m at the gate now.", "No problem!"];
const CUSTOMER_REPLIES = ["Okay, thank you!", "I’m coming out now.", "Please call when you get here.", "I’m wearing a green shirt.", "Alright 👍"];

export function replyInChat(orderId: string, fromId: string, asRider: boolean) {
  later(`chat-${orderId}`, rand(1800, 3500), () => {
    const m: ChatMessage = {
      id: uid("msg"),
      order_id: orderId,
      sender_id: fromId,
      body: pick(asRider ? RIDER_REPLIES : CUSTOMER_REPLIES),
      created_at: now(),
    };
    db.messages.set(orderId, [...(db.messages.get(orderId) ?? []), m]);
    mockBus.emit(CH.chat(orderId), "chat_message", m);
  });
}
