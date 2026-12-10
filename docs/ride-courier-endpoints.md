# ABK Ride: API contract for the ride and courier frontend

This file lists every endpoint the redesigned frontend uses. Each row has one of three statuses:

- **LIVE**: the endpoint already exists on `api.prumpt.ng`, and the app calls it today.
- **NEW**: the app already calls this endpoint. Until the backend ships it, the UI degrades gracefully. A 404, 405 or 501 response is caught by `isNotImplemented()` in `lib/client.ts`.
- **RECOMMENDED**: the app does not call this endpoint yet. A complete platform should have it.

Base URL: `EXPO_PUBLIC_API_URL`, which defaults to `https://api.prumpt.ng`. Every request except auth sends `Authorization: Bearer <access>`.

---

## 1. Auth and profile

| Status | Method & path | Used by |
|---|---|---|
| LIVE | `POST /api/v1/auth/register` | Register |
| LIVE | `POST /api/v1/auth/login` | Login |
| LIVE | `POST /api/v1/auth/logout` | Settings → Log out |
| LIVE | `GET  /api/v1/auth/current-user` | App start, after a profile edit |
| LIVE | `PATCH /api/v1/auth/update-profile` | Settings → Personal info |
| LIVE | `PATCH /api/v1/auth/update-user-image` | Settings → Personal info |
| LIVE | `POST /api/v1/auth/send-otp` / `verify-otp` | Email verification |
| LIVE | `POST /api/v1/auth/forgot-password` / `verify-reset-otp` / `reset-password` | Forgot-password flow |
| LIVE | `POST /api/v1/auth/change-password` | Settings |
| RECOMMENDED | `DELETE /api/v1/auth/me` | Account deletion. App Store rules require this; the app currently sends the user to support instead. |
| LIVE | `POST /api/v1/notifications/push-token` | Push registration |

## 2. Rider onboarding and operations

| Status | Method & path | Notes |
|---|---|---|
| LIVE | `POST /api/v1/riders` | Body: `vehicle_type` (`car`, `tricycle` or `motorcycle`), `nin`, `settlement_bank`, `account_number` |
| LIVE | `GET  /api/v1/riders/me` | The reviewing screen polls `kyc_status` every 5 s |
| LIVE | `PATCH /api/v1/riders/me` | Vehicle make, model, colour and plate |
| LIVE | `PATCH /api/v1/riders/me/vehicle-image` | multipart `file` |
| LIVE | `PATCH /api/v1/riders/me/location` | **Now sent continuously** while the rider is online or on a job: every 4 s, or after 30 m of movement. Body: `{ is_available, current_lat, current_lng, heading? }`. Please accept and store `heading` (degrees, 0 = north) and relay it on the rider SSE stream. |
| NEW (backend) | Accept `tricycle` in `vehicle_type` | The old UI only offered motorcycle and bicycle |
| RECOMMENDED | `GET /api/v1/banks/resolve?account_number=&bank_code=` | **Security:** account-name lookup currently calls Paystack directly from the app with a secret key. That key must move server-side. |
| RECOMMENDED | `GET /api/v1/riders/me/earnings?period=day\|week\|month` | Earnings card. The app currently sums completed orders on the client. |

## 3. Pricing and ordering

| Status | Method & path | Notes |
|---|---|---|
| LIVE | `POST /api/v1/orders/preview-delivery-price` | Body: `{ pickup, dropoff, service_type? }` |
| NEW (fields) | ↳ response `fares` and `duration_minutes` | `fares` maps product ids to amounts, e.g. `{ "bike": "600", "keke": "800", "car": "1500", "luxury": "2500", "courier_bike": "700", "courier_keke": "900", "courier_car": "1600" }`. Without it, the app estimates each fare from `total_amount × multiplier` (see `lib/vehicles.ts`). |
| LIVE | `POST /api/v1/orders` | Create order |
| NEW (fields) | ↳ body `service_type`, `product_id`, `vehicle_type`, `payment_method`, `package_note`, `receiver.recipient_name` | For **rides**, the app sends the customer's own contact as `receiver`, because rides need no receiver. Please return these fields on `OrderRead`, along with `distance_km`. |
| LIVE | `GET  /api/v1/orders` | Supports `page` and `page_size`. The app accepts either an array or `{ items }`. |
| LIVE | `GET  /api/v1/orders/{id}` | |
| LIVE | `POST /api/v1/orders/{id}/cancel` | |

### Matching rule the backend must enforce

When an order is created with a `vehicle_type`, broadcast it only to online riders with that vehicle type. Reject a `POST …/bids` from a rider whose vehicle doesn't match. The rider app filters on the client too, but only when `vehicle_type` is present on the order.

## 4. Bidding

| Status | Method & path | Notes |
|---|---|---|
| LIVE | `POST /api/v1/job_bids/orders/{id}/bids` | Rider sends an offer. The backend reads the rider's current location. |
| LIVE | `GET  /api/v1/orders/{id}/bids` | The customer polls every 6 s, in addition to SSE |
| NEW (fields) | ↳ bid `amount`, `eta_minutes`, `vehicle_type`, `avg_rating`, `rider` (`RiderRead` with `account`) | Shown on the customer's bid cards |
| LIVE | `POST /api/v1/orders/{id}/bids/{bid_id}/accept-and-activate` | Body: `{ payment_method }`. The backend must close bidding and reject the other bids. |

## 5. Trip lifecycle

### Courier (code-verified)

| Status | Method & path | Notes |
|---|---|---|
| LIVE | `POST /api/v1/orders/{id}/verify-dropoff-otp-and-order-intransit` | **Pickup** code. The path name is odd but kept as is. Body: `{ otp_code }`. |
| LIVE | `POST /api/v1/orders/{id}/verify-dropoff-otp-and-order-completed` | **Drop-off** code. Body: `{ otp_code }`. |
| NEW (field) | `OrderRead.pickup_otp` (visible to the **customer** only) | The customer shows this code to the rider at pickup |
| (backend) | SMS or email the drop-off code to `recipient_phone` / `recipient_email` once the order is accepted | |

A rider can hold **several courier jobs at once**: the app shows a job queue. Rides are exclusive. The backend should allow multiple concurrent `accepted`, `picked_up` or `in_transit` courier orders per rider, and refuse a ride bid while the rider has any active job.

### Ride (no codes)

| Status | Method & path | Effect |
|---|---|---|
| NEW | `POST /api/v1/orders/{id}/arrive-pickup` | Notify the customer that the rider is outside. Status stays `accepted`. Optionally set `arrived_at`. |
| NEW | `POST /api/v1/orders/{id}/start-trip` | `accepted` → `in_transit`, sets `picked_up_at` |
| NEW | `POST /api/v1/orders/{id}/complete-trip` | `in_transit` → `delivered`, sets `delivered_at`. For cash orders, mark payment as collected. |

Each of these returns the updated `OrderRead`. Until they exist, the rider sees "Not available yet".

## 6. Ratings and chat

| Status | Method & path | Notes |
|---|---|---|
| NEW | `POST /api/v1/orders/{id}/rate` | Body: `{ rating: 1-5, comment?, tags?: string[] }`. Update the rider's `avg_rating`. Return `rating` on `OrderRead`. |
| NEW | `GET  /api/v1/orders/{id}/messages` | Returns `ChatMessage[]`: `{ id, order_id, sender_id, body, created_at, read_at? }` |
| NEW | `POST /api/v1/orders/{id}/messages` | Body: `{ body }` |
| NEW | `GET  /sse/chat?token=&order_id=` | Emits `message` events with a `ChatMessage`. Until it exists, chat falls back to SMS. |

## 7. Realtime (SSE)

All streams take `?token=<access>`.

| Status | Stream | Events |
|---|---|---|
| LIVE | `/sse/orders` | `OrderRead` on create or update. **Riders:** new `searching` orders near them. **Customers:** their own orders. |
| LIVE | `/sse/job_bids` | `new_bid`, `bid_accepted` (rider receives the accepted order), `bid_rejected`, `heartbeat` |
| LIVE | `/sse/notifications` | `NotificationFull`. `action_url` should be an in-app path such as `/history/{id}`. |
| LIVE | `/sse/rider_location?order_id=` | `rider_update`: `RiderRead` with `current_lat`, `current_lng` and **`heading`**. Push one on every location PATCH from the assigned rider so the marker moves smoothly. The app subscribes once per order. |

## 8. Payments

| Status | Method & path | Notes |
|---|---|---|
| LIVE | Paystack checkout via `paystack_authorization_url` on `OrderRead` | Opened in an in-app browser |
| RECOMMENDED | `POST /api/v1/payments/paystack/webhook` (server) | Mark `payment_status=paid` and push an order update over SSE |
| RECOMMENDED | `POST /api/v1/orders/{id}/payments/retry` | Fresh authorization URL after a failure |

## 9. Support

| Status | Method & path |
|---|---|
| LIVE | `POST /api/v1/contact/` with `{ full_name, email, description }`. The app prefixes the description with the topic and order id. |
| RECOMMENDED | Add an `order_id` field and a `category` field to reports. |
