/**
 * Demo-mode data. Accounts (and rider profiles) persist in SecureStore so a
 * reload keeps you signed in; orders, bids and chat live in memory.
 */
import type { CurrentUser } from "@/lib/actions/auth.actions";
import type { ChatMessage } from "@/lib/actions/chat.actions";
import type { NotificationFull } from "@/lib/actions/notifications.actions";
import type { OrderBid, OrderRead } from "@/lib/actions/orders.actions";
import type { RiderDetail, RiderRead, VehicleType } from "@/lib/actions/riders.actions";
import * as SecureStore from "expo-secure-store";

export interface MockAccount {
  user: CurrentUser;
  rider?: RiderDetail;
}

const now = () => new Date().toISOString();
let seq = 0;
export const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
export const rand = (min: number, max: number) => min + Math.random() * (max - min);
export const code = (len = 4) =>
  Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join("");

// ------------------------------------------------------------- accounts
const keyFor = (email: string) => `abk_mock_${email.toLowerCase().replace(/[^a-z0-9._-]/g, "_")}`;
export const tokenFor = (email: string) => `mock.${email.toLowerCase()}`;
export const emailFromToken = (token?: string | null) =>
  token?.startsWith("mock.") ? token.slice(5) : null;

const accounts = new Map<string, MockAccount>();

export async function loadAccount(email: string): Promise<MockAccount | null> {
  const e = email.toLowerCase();
  if (accounts.has(e)) return accounts.get(e)!;
  try {
    const raw = await SecureStore.getItemAsync(keyFor(e));
    if (raw) {
      const acc = JSON.parse(raw) as MockAccount;
      accounts.set(e, acc);
      return acc;
    }
  } catch {}
  return null;
}

export async function saveAccount(acc: MockAccount) {
  const e = (acc.user.email ?? "").toLowerCase();
  accounts.set(e, acc);
  try {
    await SecureStore.setItemAsync(keyFor(e), JSON.stringify(acc));
  } catch {}
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/** Any email signs in: unknown emails get an account named after the address. */
export async function accountForLogin(email: string): Promise<MockAccount> {
  const existing = await loadAccount(email);
  if (existing) return existing;
  const local = email.split("@")[0].replace(/[^a-zA-Z.]/g, " ").split(/[.\s]+/).filter(Boolean);
  const acc: MockAccount = {
    user: newUser({
      first_name: titleCase(local[0] ?? "ABK"),
      last_name: titleCase(local[1] ?? "User"),
      email,
      phone_number: "08031234567",
      state: "Lagos",
    }),
  };
  // Emails with "rider"/"driver" in them get a verified rider profile, to
  // explore driver mode without onboarding.
  if (/rider|driver/i.test(email)) acc.rider = newRiderDetail(acc.user, "motorcycle", true);
  await saveAccount(acc);
  return acc;
}

export function newUser(p: Partial<CurrentUser> & { first_name: string; last_name: string }): CurrentUser {
  return {
    id: uid("user"),
    role: "regular",
    status: "active",
    created_at: now(),
    email: null,
    phone_number: null,
    state: null,
    image: null,
    ...p,
  };
}

export function newRiderDetail(account: CurrentUser, vehicle: VehicleType, complete = false): RiderDetail {
  const v = VEHICLES[vehicle === "bicycle" ? "motorcycle" : vehicle];
  return {
    id: uid("rider"),
    account,
    vehicle_type: vehicle,
    plate_number: complete ? plate() : null,
    vehicle_brand: complete ? v.brand : null,
    vehicle_model: complete ? v.model : null,
    vehicle_color: complete ? v.color : null,
    nin: complete ? "12345678901" : null,
    kyc_status: complete ? "verified" : "pending",
    kyc_json_response: null,
    avg_rating: complete ? 4.8 : 0,
    settlement_bank: complete ? "058" : null,
    account_number: complete ? "0123456789" : null,
    subaccount_code: null,
    subaccount_id: null,
    transfer_recipient_code: null,
    total_jobs: complete ? 128 : 0,
    total_amount: complete ? 186500 : 0,
    amount_in_escrow: complete ? 4200 : 0,
    total_profits: complete ? 158400 : 0,
    total_online_hours: complete ? 212 : 0,
    total_delivery_distance: complete ? 642 : 0,
    is_available: false,
    current_lat: null,
    current_lng: null,
    vehicle_image: null,
    created_at: now(),
    updated_at: now(),
  };
}

// --------------------------------------------------------------- people
const FIRST = ["Chinedu", "Tunde", "Ibrahim", "Emeka", "Segun", "Musa", "Femi", "Uche", "Kelechi", "Yusuf", "Bayo", "Obinna"];
const LAST = ["Okafor", "Adeyemi", "Bello", "Nwosu", "Balogun", "Abubakar", "Eze", "Ogunleye", "Okonkwo", "Danjuma"];
const CUST_FIRST = ["Ada", "Funmi", "Zainab", "Chioma", "Tolu", "Ngozi", "Amaka", "Hauwa", "Bisi", "Ifeoma", "David", "Samuel"];

const VEHICLES: Record<"car" | "tricycle" | "motorcycle", { brand: string; model: string; color: string }> = {
  car: { brand: "Toyota", model: "Corolla", color: "Silver" },
  tricycle: { brand: "Bajaj", model: "RE", color: "Yellow" },
  motorcycle: { brand: "Bajaj", model: "Boxer", color: "Red" },
};
const CAR_MODELS = [
  { brand: "Toyota", model: "Corolla", color: "Silver" },
  { brand: "Honda", model: "Accord", color: "Black" },
  { brand: "Toyota", model: "Camry", color: "Blue" },
  { brand: "Hyundai", model: "Elantra", color: "Grey" },
];
const LUXURY_MODELS = [
  { brand: "Lexus", model: "ES 350", color: "White" },
  { brand: "Mercedes-Benz", model: "E-Class", color: "Black" },
  { brand: "Toyota", model: "Avalon", color: "Black" },
];
const plate = () =>
  `${pick(["LAG", "ABJ", "KJA", "EKY", "FST"])}-${code(3)}${pick(["AA", "KD", "XY", "BC"])}`;

export function fakeCustomer(): CurrentUser {
  return newUser({
    first_name: pick(CUST_FIRST),
    last_name: pick(LAST),
    email: "customer@example.com",
    phone_number: `080${code(8)}`,
  });
}

export function fakeRider(
  vehicle: "car" | "tricycle" | "motorcycle",
  lat: number,
  lng: number,
  luxury = false,
): RiderRead {
  const v = vehicle === "car" ? pick(luxury ? LUXURY_MODELS : CAR_MODELS) : VEHICLES[vehicle];
  const account = newUser({
    first_name: pick(FIRST),
    last_name: pick(LAST),
    phone_number: `081${code(8)}`,
    role: "rider",
  });
  return {
    id: uid("rider"),
    account,
    vehicle_type: vehicle,
    plate_number: plate(),
    vehicle_brand: v.brand,
    vehicle_model: v.model,
    vehicle_color: v.color,
    kyc_status: "verified",
    avg_rating: Math.round(rand(4.4, 5) * 10) / 10,
    is_available: true,
    current_lat: lat,
    current_lng: lng,
    heading: 0,
    vehicle_image: null,
    created_at: now(),
    updated_at: now(),
  };
}

export const riderReadOf = (d: RiderDetail): RiderRead => ({
  id: d.id,
  account: d.account,
  vehicle_type: d.vehicle_type,
  plate_number: d.plate_number,
  vehicle_brand: d.vehicle_brand,
  vehicle_model: d.vehicle_model,
  vehicle_color: d.vehicle_color,
  kyc_status: d.kyc_status,
  avg_rating: d.avg_rating,
  is_available: d.is_available,
  current_lat: d.current_lat,
  current_lng: d.current_lng,
  vehicle_image: d.vehicle_image ? { url: d.vehicle_image.url } : null,
  created_at: d.created_at,
  updated_at: d.updated_at,
});

// ------------------------------------------------------- live (memory)
export const db = {
  orders: new Map<string, OrderRead>(),
  bids: new Map<string, OrderBid[]>(),
  messages: new Map<string, ChatMessage[]>(),
  notifications: [] as NotificationFull[],
  /** Orders already seeded into history, per account email. */
  seeded: new Set<string>(),
};

export const touch = (o: OrderRead, patch: Partial<OrderRead>): OrderRead => {
  const next = { ...o, ...patch, updated_at: now() };
  db.orders.set(o.id, next);
  return next;
};

export { now };
