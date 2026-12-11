/**
 * Axios adapter that answers every API call in demo mode. Routes mirror
 * docs/ride-courier-endpoints.md so swapping to the real backend is just
 * EXPO_PUBLIC_USE_MOCK_API=false.
 */
import type { OrderBid, OrderRead, OrderStatus } from "@/lib/actions/orders.actions";
import type { RiderDetail } from "@/lib/actions/riders.actions";
import { LatLng, toLatLng } from "@/lib/geo";
import { getProduct, ProductId } from "@/lib/vehicles";
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import * as Location from "expo-location";
import { CH, mockBus } from "./bus";
import {
  accountForLogin,
  code,
  db,
  emailFromToken,
  fakeCustomer,
  fakeRider,
  loadAccount,
  MockAccount,
  newRiderDetail,
  newUser,
  now,
  rand,
  riderReadOf,
  saveAccount,
  tokenFor,
  touch,
  uid,
} from "./db";
import { mockPlaces } from "./places";
import { offset } from "./routes";
import {
  answerRiderBid,
  creditRider,
  emitOrder,
  ensureRequestFeed,
  faresFor,
  notify,
  replyInChat,
  startBidding,
  startSimulatedTrip,
  stopOrderSim,
  stopRequestFeed,
} from "./simulation";

class HttpError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(typeof body === "object" && body && "detail" in body ? String((body as any).detail) : `HTTP ${status}`);
  }
}
const fail = (status: number, detail: string): never => {
  throw new HttpError(status, { detail });
};

interface Ctx {
  body: any;
  params: Record<string, any>;
  token: string | null;
}
type Handler = (ctx: Ctx, m: RegExpMatchArray) => Promise<unknown> | unknown;

// ------------------------------------------------------------ helpers
async function me(ctx: Ctx): Promise<MockAccount> {
  const email = emailFromToken(ctx.token);
  const acc = email ? await loadAccount(email) : null;
  if (!acc) fail(401, "Session expired. Please sign in again.");
  return acc!;
}

const order = (id: string) => db.orders.get(id) ?? fail(404, "Order not found");
const ok = (message = "OK") => ({ message });

/** FormData from RN keeps its parts in `_parts`. */
const fileUri = (data: any): string | null => {
  const parts: [string, any][] = data?._parts ?? data?.getParts?.()?.map((p: any) => [p.fieldName, p]) ?? [];
  const file = parts.find(([, v]) => v && typeof v === "object" && v.uri)?.[1];
  return file?.uri ?? null;
};

const userWithRole = (acc: MockAccount) => ({
  ...acc.user,
  role: acc.rider ? ("rider" as const) : acc.user.role,
  is_rider: !!acc.rider,
  last_login_at: now(),
  updated_at: now(),
});

async function here(): Promise<LatLng> {
  const last = await Location.getLastKnownPositionAsync().catch(() => null);
  return last?.coords ?? { latitude: 6.5244, longitude: 3.3792 };
}

/** A few finished trips so History, receipts and stats aren't empty. */
async function seedHistory(acc: MockAccount) {
  const email = acc.user.email ?? "";
  if (db.seeded.has(email)) return;
  db.seeded.add(email);
  const center = await here();
  const places = mockPlaces(center);
  const asRider = !!acc.rider?.plate_number;
  const kinds: [ProductId, OrderStatus, number][] = asRider
    ? [
        [acc.rider!.vehicle_type === "car" ? "car" : acc.rider!.vehicle_type === "tricycle" ? "keke" : "bike", "delivered", 1],
        [acc.rider!.vehicle_type === "car" ? "courier_car" : acc.rider!.vehicle_type === "tricycle" ? "courier_keke" : "courier_bike", "delivered", 2],
        [acc.rider!.vehicle_type === "car" ? "luxury" : acc.rider!.vehicle_type === "tricycle" ? "keke" : "bike", "delivered", 4],
      ]
    : [
        ["keke", "delivered", 1],
        ["courier_bike", "delivered", 2],
        ["car", "cancelled", 3],
        ["bike", "delivered", 6],
      ];
  kinds.forEach(([productId, status, daysAgo], i) => {
    const product = getProduct(productId)!;
    const from = places[(i * 3) % places.length];
    const to = places[(i * 3 + 5) % places.length];
    const { km, fares } = faresFor(from.coordinate, to.coordinate);
    const at = new Date(Date.now() - daysAgo * 86400000 - i * 3600000);
    const iso = (mins: number) => new Date(at.getTime() + mins * 60000).toISOString();
    const rider = asRider
      ? riderReadOf(acc.rider!)
      : fakeRider(product.vehicleType, from.coordinate.latitude, from.coordinate.longitude);
    const customer = asRider ? fakeCustomer() : acc.user;
    const o: OrderRead = {
      id: uid("order"),
      customer,
      rider: status === "cancelled" ? undefined : rider,
      pickup_address: from.address,
      pickup_lat: String(from.coordinate.latitude),
      pickup_lng: String(from.coordinate.longitude),
      dropoff_address: to.address,
      dropoff_lat: String(to.coordinate.latitude),
      dropoff_lng: String(to.coordinate.longitude),
      recipient_name: product.service === "ride" ? `${customer.first_name} ${customer.last_name}` : "Kemi Adebayo",
      recipient_phone: product.service === "ride" ? (customer.phone_number ?? "") : "09012345678",
      recipient_email: null,
      status,
      payment_method: i % 2 ? "paystack" : "cash_on_delivery",
      payment_status: status === "delivered" ? "paid" : "pending",
      delivery_fee: String(fares[productId]),
      total_amount: String(fares[productId]),
      paystack_reference: null,
      paystack_authorization_url: null,
      requested_at: iso(0),
      accepted_at: status === "cancelled" ? null : iso(2),
      picked_up_at: status === "delivered" ? iso(9) : null,
      delivered_at: status === "delivered" ? iso(9 + Math.round((km / product.speedKmh) * 60)) : null,
      cancelled_at: status === "cancelled" ? iso(3) : null,
      created_at: iso(0),
      updated_at: iso(20),
      service_type: product.service,
      product_id: productId,
      vehicle_type: product.vehicleType,
      distance_km: Math.round(km * 10) / 10,
      rating: status === "delivered" ? 5 : null,
    };
    db.orders.set(o.id, o);
  });
}

const isMineAsCustomer = (o: OrderRead, acc: MockAccount) => o.customer?.id === acc.user.id;
const isMineAsRider = (o: OrderRead, acc: MockAccount) =>
  !!o.rider && "account" in o.rider && o.rider.account?.id === acc.user.id;

async function finishJob(acc: MockAccount, o: OrderRead) {
  const done = touch(o, { status: "delivered", delivered_at: now(), payment_status: "paid" });
  emitOrder(done);
  await creditRider(acc, done);
  notify("Job completed", `₦${Number(done.total_amount || 0).toLocaleString()} added to your earnings.`);
  return done;
}

// ------------------------------------------------------------- routes
const routes: [string, RegExp, Handler][] = [
  // ---- auth
  ["POST", /^\/api\/v1\/auth\/login$/, async ({ body }) => {
    const email = String(body?.email ?? "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) fail(400, "Enter a valid email address");
    if (!body?.password) fail(400, "Enter your password");
    const acc = await accountForLogin(email);
    return { message: "Signed in", data: { access: tokenFor(email), refresh: "mock-refresh", user: userWithRole(acc) } };
  }],
  ["POST", /^\/api\/v1\/auth\/register$/, async ({ body }) => {
    const email = String(body?.email ?? "").trim().toLowerCase();
    const existing = await loadAccount(email);
    const user = newUser({
      id: existing?.user.id,
      first_name: body.first_name,
      last_name: body.last_name,
      email,
      phone_number: body.phone_number ?? null,
      state: body.state ?? null,
    } as any);
    await saveAccount({ user, rider: existing?.rider });
    return { message: "Account created. Check your email for a code.", data: user };
  }],
  ["POST", /^\/api\/v1\/auth\/(logout|send-otp|verify-otp|forgot-password|verify-reset-otp|reset-password|change-password)$/, ({ body }, m) => {
    if ((m[1] === "verify-otp" || m[1] === "verify-reset-otp") && !/^\d{6}$/.test(String(body?.otp_code ?? "")))
      fail(400, "Enter the 6-digit code");
    if (m[1] === "logout") stopRequestFeed();
    return ok();
  }],
  ["GET", /^\/api\/v1\/auth\/current-user$/, async (ctx) => ({ message: "OK", data: userWithRole(await me(ctx)) })],
  ["PATCH", /^\/api\/v1\/auth\/update-profile$/, async (ctx) => {
    const acc = await me(ctx);
    acc.user = { ...acc.user, ...ctx.body };
    if (acc.rider) acc.rider.account = acc.user;
    await saveAccount(acc);
    return { message: "Profile updated", data: acc.user };
  }],
  ["PATCH", /^\/api\/v1\/auth\/update-user-image$/, async (ctx) => {
    const acc = await me(ctx);
    const url = fileUri(ctx.body);
    if (url) acc.user = { ...acc.user, image: { id: 1, key: "avatar", alt_text: "Profile photo", url } };
    if (acc.rider) acc.rider.account = acc.user;
    await saveAccount(acc);
    return { message: "Photo updated", data: acc.user };
  }],

  // ---- riders
  ["GET", /^\/api\/v1\/riders\/me$/, async (ctx) => (await me(ctx)).rider ?? fail(404, "Rider profile not found")],
  ["POST", /^\/api\/v1\/riders$/, async (ctx) => {
    const acc = await me(ctx);
    const rider: RiderDetail = { ...newRiderDetail(acc.user, ctx.body.vehicle_type), ...ctx.body, kyc_status: "pending" };
    acc.rider = rider;
    acc.user = { ...acc.user, role: "rider" };
    rider.account = acc.user;
    await saveAccount(acc);
    return { message: "Rider profile created", data: riderReadOf(rider) };
  }],
  ["PATCH", /^\/api\/v1\/riders\/me$/, async (ctx) => {
    const acc = await me(ctx);
    if (!acc.rider) fail(404, "Rider profile not found");
    acc.rider = { ...acc.rider!, ...ctx.body, updated_at: now() };
    // Demo KYC: verified a few seconds after the profile is complete.
    if (acc.rider!.kyc_status === "pending" && acc.rider!.plate_number && acc.rider!.nin) {
      setTimeout(async () => {
        const fresh = await loadAccount(acc.user.email!);
        if (fresh?.rider) {
          fresh.rider = { ...fresh.rider, kyc_status: "verified" };
          await saveAccount(fresh);
          notify("You’re verified 🎉", "Your rider profile was approved. Go online to start earning.");
        }
      }, 6000);
    }
    await saveAccount(acc);
    return acc.rider;
  }],
  ["PATCH", /^\/api\/v1\/riders\/me\/vehicle-image$/, async (ctx) => {
    const acc = await me(ctx);
    if (!acc.rider) fail(404, "Rider profile not found");
    const url = fileUri(ctx.body);
    if (url) acc.rider!.vehicle_image = { id: 2, key: "vehicle", alt_text: "Vehicle", url };
    await saveAccount(acc);
    return acc.rider;
  }],
  ["PATCH", /^\/api\/v1\/riders\/me\/location$/, async (ctx) => {
    const acc = await me(ctx);
    if (!acc.rider) fail(404, "Rider profile not found");
    const { is_available, current_lat, current_lng } = ctx.body ?? {};
    const wasAvailable = acc.rider!.is_available;
    acc.rider = {
      ...acc.rider!,
      is_available: is_available ?? acc.rider!.is_available,
      current_lat: current_lat ?? acc.rider!.current_lat,
      current_lng: current_lng ?? acc.rider!.current_lng,
    };
    if (acc.rider!.is_available) ensureRequestFeed(acc);
    else stopRequestFeed();
    if (wasAvailable !== acc.rider!.is_available) await saveAccount(acc);
    // Relay to anyone tracking this rider's active jobs.
    [...db.orders.values()]
      .filter((o) => isMineAsRider(o, acc) && ["rider_assigned", "accepted", "picked_up", "in_transit"].includes(o.status))
      .forEach((o) => mockBus.emit(CH.riderLocation(o.id), "rider_update", { ...riderReadOf(acc.rider!), heading: ctx.body?.heading ?? null }));
    return acc.rider;
  }],

  // ---- orders
  ["POST", /^\/api\/v1\/orders\/preview-delivery-price$/, ({ body }) => {
    const { km, base, fares, minutes } = faresFor(
      { latitude: body.pickup.lat, longitude: body.pickup.lng },
      { latitude: body.dropoff.lat, longitude: body.dropoff.lng },
    );
    return { distance_km: Math.round(km * 10) / 10, delivery_fee: String(base), total_amount: String(base), fares, duration_minutes: minutes };
  }],
  ["POST", /^\/api\/v1\/orders$/, async (ctx) => {
    const acc = await me(ctx);
    const b = ctx.body;
    const productId: ProductId = b.product_id ?? (b.service_type === "ride" ? "bike" : "courier_bike");
    const product = getProduct(productId)!;
    const { km, fares } = faresFor({ latitude: b.pickup.lat, longitude: b.pickup.lng }, { latitude: b.dropoff.lat, longitude: b.dropoff.lng });
    const o: OrderRead = {
      id: uid("order"),
      customer: acc.user,
      pickup_address: b.pickup.address,
      pickup_lat: String(b.pickup.lat),
      pickup_lng: String(b.pickup.lng),
      dropoff_address: b.dropoff.address,
      dropoff_lat: String(b.dropoff.lat),
      dropoff_lng: String(b.dropoff.lng),
      recipient_name: b.receiver?.recipient_name ?? null,
      recipient_phone: b.receiver?.recipient_phone ?? "",
      recipient_email: b.receiver?.recipient_email || null,
      status: "searching",
      payment_method: b.payment_method ?? null,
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
      pickup_otp: product.service === "courier" ? code(4) : null,
      package_note: b.package_note ?? null,
    };
    db.orders.set(o.id, o);
    startBidding(o.id);
    return o;
  }],
  ["GET", /^\/api\/v1\/orders$/, async (ctx) => {
    const acc = await me(ctx);
    await seedHistory(acc);
    return [...db.orders.values()]
      .filter((o) => isMineAsCustomer(o, acc) || isMineAsRider(o, acc))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }],
  ["GET", /^\/api\/v1\/orders\/([^/]+)$/, (_c, m) => order(m[1])],
  ["GET", /^\/api\/v1\/orders\/([^/]+)\/bids$/, (_c, m) => db.bids.get(m[1]) ?? []],
  ["POST", /^\/api\/v1\/orders\/([^/]+)\/bids\/([^/]+)\/(accept|accept-and-activate)$/, ({ body }, m) => {
    const o = order(m[1]);
    if (o.status !== "searching") fail(400, "This request already has a rider");
    const bid = (db.bids.get(o.id) ?? []).find((x) => x.id === m[2]) ?? fail(404, "Offer no longer available");
    stopOrderSim(o.id);
    db.bids.set(o.id, (db.bids.get(o.id) ?? []).map((x) => ({ ...x, status: x.id === bid.id ? "accepted" : "rejected" })));
    const method = body?.payment_method ?? o.payment_method;
    const updated = touch(o, {
      status: "rider_assigned",
      rider: bid.rider as any,
      accepted_at: now(),
      payment_method: method,
      // Demo: in-app payments succeed instantly (no Paystack checkout page).
      payment_status: method === "paystack" ? "paid" : "pending",
      total_amount: String(bid.amount ?? o.total_amount),
    });
    emitOrder(updated);
    startSimulatedTrip(o.id);
    return updated;
  }],
  ["PATCH", /^\/api\/v1\/orders\/([^/]+)\/activate$/, ({ body }, m) => touch(order(m[1]), { payment_method: body?.payment_method })],
  ["POST", /^\/api\/v1\/orders\/([^/]+)\/cancel$/, (_c, m) => {
    const o = order(m[1]);
    if (o.status === "delivered") fail(400, "This trip is already complete");
    stopOrderSim(o.id);
    const updated = touch(o, { status: "cancelled", cancelled_at: now() });
    emitOrder(updated);
    return updated;
  }],
  ["POST", /^\/api\/v1\/orders\/([^/]+)\/arrive-pickup$/, (_c, m) => {
    const updated = touch(order(m[1]), { status: "accepted" });
    emitOrder(updated);
    return updated;
  }],
  ["POST", /^\/api\/v1\/orders\/([^/]+)\/start-trip$/, (_c, m) => {
    const updated = touch(order(m[1]), { status: "in_transit", picked_up_at: now() });
    emitOrder(updated);
    return updated;
  }],
  ["POST", /^\/api\/v1\/orders\/([^/]+)\/verify-dropoff-otp-and-order-intransit$/, ({ body }, m) => {
    if (!/^\d{4,6}$/.test(String(body?.otp_code ?? ""))) fail(400, "Enter the pickup code");
    const updated = touch(order(m[1]), { status: "in_transit", picked_up_at: now() });
    emitOrder(updated);
    return updated;
  }],
  ["POST", /^\/api\/v1\/orders\/([^/]+)\/(complete-trip|verify-dropoff-otp-and-order-completed)$/, async (ctx, m) => {
    if (m[2] !== "complete-trip" && !/^\d{4,6}$/.test(String(ctx.body?.otp_code ?? ""))) fail(400, "Enter the drop-off code");
    return finishJob(await me(ctx), order(m[1]));
  }],
  ["POST", /^\/api\/v1\/orders\/([^/]+)\/rate$/, ({ body }, m) => touch(order(m[1]), { rating: body?.rating ?? null })],

  // ---- chat
  ["GET", /^\/api\/v1\/orders\/([^/]+)\/messages$/, (_c, m) => db.messages.get(m[1]) ?? []],
  ["POST", /^\/api\/v1\/orders\/([^/]+)\/messages$/, async (ctx, m) => {
    const acc = await me(ctx);
    const o = order(m[1]);
    const msg = { id: uid("msg"), order_id: o.id, sender_id: acc.user.id, body: String(ctx.body?.body ?? ""), created_at: now() };
    db.messages.set(o.id, [...(db.messages.get(o.id) ?? []), msg]);
    const asCustomer = isMineAsCustomer(o, acc);
    const other = asCustomer ? (o.rider && "account" in o.rider ? o.rider.account?.id : o.rider?.id) : o.customer?.id;
    if (other) replyInChat(o.id, other, asCustomer);
    return msg;
  }],

  // ---- job bids (rider)
  ["POST", /^\/api\/v1\/job_bids\/orders\/([^/]+)\/bids$/, async (ctx, m) => {
    const acc = await me(ctx);
    const o = order(m[1]);
    if (!acc.rider) fail(400, "Complete your rider profile first");
    if (o.status !== "searching") fail(400, "This request was taken by another rider");
    const pos = toLatLng(acc.rider!.current_lat, acc.rider!.current_lng) ?? offset(toLatLng(o.pickup_lat, o.pickup_lng)!, 0.8, rand(0, 360));
    const bid: OrderBid = {
      id: uid("bid"),
      order_id: o.id,
      rider_id: acc.rider!.id,
      bid_lat: pos.latitude,
      bid_lng: pos.longitude,
      status: "pending",
      created_at: now(),
      rider: riderReadOf(acc.rider!),
    };
    db.bids.set(o.id, [...(db.bids.get(o.id) ?? []), bid]);
    answerRiderBid(o.id, bid, acc);
    return { ...bid, rider: acc.user, order: o };
  }],

  // ---- notifications, contact, files, health
  ["GET", /^\/api\/v1\/notifications$/, () => db.notifications],
  ["PATCH", /^\/api\/v1\/notifications\/([^/]+)\/read$/, (_c, m) => {
    const n = db.notifications.find((x) => x.id === m[1]) ?? fail(404, "Not found");
    n.is_read = true;
    n.read_at = now();
    return n;
  }],
  ["POST", /^\/api\/v1\/notifications\/push-token$/, () => ok("Saved")],
  ["POST", /^\/api\/v1\/contact$/, () => ok("Thanks, we’ve received your report and will get back to you by email.")],
  ["POST", /^\/api\/v1\/base\/files$/, ({ body }) => ({ id: Date.now(), key: "upload", url: fileUri(body) })],
  ["GET", /^\/api\/v1\/base\/files$/, () => ({ items: [], meta: { page: 1, page_size: 20, total_items: 0, total_pages: 0, has_next: false, has_previous: false, next_page: null, previous_page: null } })],
  ["GET", /^\/api\/v1\/health$/, () => ({ status: "ok", mock: true })],
];

// ------------------------------------------------------------ adapter
const respond = (config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse => ({
  data,
  status,
  statusText: status < 400 ? "OK" : "Error",
  headers: {},
  config,
  request: {},
});

export const mockAdapter: AxiosAdapter = async (config) => {
  await new Promise((r) => setTimeout(r, rand(220, 600)));
  const method = (config.method ?? "get").toUpperCase();
  const path = (config.url ?? "").replace(/^https?:\/\/[^/]+/, "").split("?")[0].replace(/\/+$/, "");
  let body = config.data;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {}
  }
  const auth = config.headers?.Authorization ?? config.headers?.authorization;
  const ctx: Ctx = {
    body,
    params: config.params ?? {},
    token: typeof auth === "string" ? auth.replace(/^Bearer\s+/i, "") : null,
  };

  for (const [m, re, handler] of routes) {
    if (m !== method) continue;
    const match = path.match(re);
    if (!match) continue;
    try {
      const data = await handler(ctx, match);
      return respond(config, method === "POST" ? 201 : 200, data);
    } catch (e) {
      if (e instanceof HttpError) {
        const response = respond(config, e.status, e.body);
        throw new AxiosError(e.message, String(e.status), config, {}, response);
      }
      throw e;
    }
  }
  const response = respond(config, 404, { detail: `Demo API: no route for ${method} ${path}` });
  throw new AxiosError("Not found", "404", config, {}, response);
};
