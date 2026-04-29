# Ride + Courier Endpoint Checklist

This app currently has a partial courier-first backend surface. A full ride-and-courier platform needs the endpoint groups below to support customer, rider, dispatch, realtime, payment, tracking, and feedback flows end to end.

## Core Auth and Profile

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/current-user`
- `PATCH /api/v1/auth/update-profile`
- `PATCH /api/v1/auth/update-user-image`
- `POST /api/v1/auth/send-otp`
- `POST /api/v1/auth/verify-otp`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/verify-reset-otp`
- `POST /api/v1/auth/reset-password`

## Rider Onboarding and Operations

- `POST /api/v1/riders`
- `GET /api/v1/riders/me`
- `PATCH /api/v1/riders/me`
- `PATCH /api/v1/riders/me/location`
- `PATCH /api/v1/riders/me/vehicle-image`
- `GET /api/v1/riders/me/active-requests`
- `GET /api/v1/riders/me/assigned-orders`
- `PATCH /api/v1/riders/me/availability`

## Vehicle Catalog and Pricing

- `GET /api/v1/transport-types`
  Returns ride and courier products such as `bike`, `keke`, `car`, `luxury`, `courier_bike`, `courier_car`.
- `POST /api/v1/pricing/preview`
  Request body should include `service_type`, `pickup`, `dropoff`, and optional package metadata.
  Response should include distance, estimated duration, and average fare per transport type.
- `POST /api/v1/pricing/requote`
  Optional for surge, reroute, or long-wait recalculation.

## Customer Request Creation

- `POST /api/v1/ride-requests`
  Should create a ride request with `service_type=ride`, selected transport type, payment method, and route.
- `POST /api/v1/courier-requests`
  Should create a courier request with receiver details, package details, and selected transport type.
- `GET /api/v1/requests/{request_id}`
- `POST /api/v1/requests/{request_id}/cancel`
- `POST /api/v1/requests/{request_id}/pause-bidding`
- `POST /api/v1/requests/{request_id}/resume-bidding`

## Bidding and Matching

- `GET /api/v1/requests/{request_id}/bids`
- `POST /api/v1/requests/{request_id}/bids`
  Rider submits a bid. Backend must validate that rider vehicle matches the requested transport type.
- `POST /api/v1/requests/{request_id}/bids/{bid_id}/accept`
- `POST /api/v1/requests/{request_id}/bids/{bid_id}/reject`
- `POST /api/v1/requests/{request_id}/bids/{bid_id}/accept-and-activate`
  Ideal endpoint when payment should be locked immediately after customer accepts a bid.
- `POST /api/v1/requests/{request_id}/stop-receiving-bids`
  Should auto-close bidding once a bid is accepted.

## Orders and Trip Lifecycle

- `POST /api/v1/orders`
  Current backend already has a generic order create endpoint, but a full platform should persist:
  `service_type`, `transport_type`, `payment_method`, `customer_notes`, `receiver`, `package_metadata`.
- `GET /api/v1/orders`
- `GET /api/v1/orders/{order_id}`
- `POST /api/v1/orders/{order_id}/assign-rider`
- `POST /api/v1/orders/{order_id}/arrive-pickup`
- `POST /api/v1/orders/{order_id}/start-trip`
  Required for ride flow where pickup confirmation starts the trip without OTP.
- `POST /api/v1/orders/{order_id}/complete-trip`
  Required for ride flow when rider reaches destination.
- `POST /api/v1/orders/{order_id}/verify-pickup-otp`
  Courier pickup code validation.
- `POST /api/v1/orders/{order_id}/verify-dropoff-otp`
  Courier dropoff code validation.
- `POST /api/v1/orders/{order_id}/cancel`
- `POST /api/v1/orders/{order_id}/rate`
- `POST /api/v1/orders/{order_id}/feedback`

## Multi-Order Courier Dispatch

- `GET /api/v1/riders/me/courier-queue`
- `POST /api/v1/riders/me/courier-queue/reorder`
- `POST /api/v1/orders/{order_id}/attach-to-route`
- `POST /api/v1/orders/{order_id}/detach-from-route`
- `GET /api/v1/routes/{route_id}`

These are required for the “one rider can carry multiple courier orders” workflow.

## Payments

- `POST /api/v1/payments/initialize`
- `POST /api/v1/payments/verify`
- `POST /api/v1/payments/webhook`
- `POST /api/v1/orders/{order_id}/activate`
- `POST /api/v1/orders/{order_id}/refund`
- `GET /api/v1/payments/{payment_id}`

## Live Tracking and Realtime

- `GET /sse/orders`
- `GET /sse/job_bids`
- `GET /sse/notifications`
- `GET /sse/rider_location?order_id={order_id}`
- `GET /sse/request_bids?request_id={request_id}`
- `GET /sse/chat?order_id={order_id}`

## Calling and Chat

- `POST /api/v1/chat/threads`
- `GET /api/v1/chat/threads/{thread_id}`
- `POST /api/v1/chat/threads/{thread_id}/messages`
- `GET /api/v1/chat/threads/{thread_id}/messages`
- `POST /api/v1/calls/token`
  If in-app calling is desired. If regular phone dialer is enough, the app can use stored phone numbers instead.

## History, Ratings, Disputes

- `GET /api/v1/history/customer`
- `GET /api/v1/history/rider`
- `GET /api/v1/orders/{order_id}/timeline`
- `POST /api/v1/orders/{order_id}/rate`
- `POST /api/v1/orders/{order_id}/feedback`
- `POST /api/v1/orders/{order_id}/report-issue`

## Current Backend Gaps vs Desired Flow

The current app/backend already exposes:

- generic order create/list/get
- generic delivery preview price
- generic bid listing
- bid accept / accept-and-activate
- cancel order
- rider location stream
- courier pickup/dropoff OTP verification

The current app/backend does **not yet clearly expose**:

- service type on orders (`ride` vs `courier`)
- transport type on orders (`car`, `luxury`, `keke`, `bike`)
- average fare matrix per transport type from backend
- ride-specific trip lifecycle endpoints (`start-trip`, `complete-trip`)
- rating / feedback APIs
- chat APIs
- in-app call token APIs
- multi-courier queue / batching APIs
- strict rider filtering by requested transport type during bidding
