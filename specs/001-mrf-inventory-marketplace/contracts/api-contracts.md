# API Contracts: Current Express API

**Feature**: `001-mrf-inventory-marketplace`
**Status**: Describes the current routes in `backend/src/index.js`; endpoints marked partial have incomplete behavior.

The API is mounted at `/api/v1`. Protected routes accept `Authorization: Bearer <Supabase access token>`. The backend verifies the token and checks the caller's `profiles.role` for protected routes. The Supabase secret key is server-side only.

## Inventory — `/api/v1/inventory`

| Method and path | Access in current code | Behavior |
|---|---|---|
| `GET /materials` | No role middleware | Returns all rows from `materials`. |
| `GET /balance/:material_id` | No role middleware | Returns `current_stock_weight` and `unit`; returns 404 when lookup fails. |
| `POST /log-material` | Collector, manager, or super admin | Accepts UUID `material_id`, positive numeric `change_amount`, and a supported `transaction_type`. Collectors are limited to `INCOMING`. Managers and collectors use their profile's assigned facility; super admins supply `facility_id`. The authenticated user supplies `user_id`. Returns `{ "success": true }` with 201. |
| `POST /materials` | Manager or super admin | Accepts `name` (2–120 chars), `category` (`Plastics`, `Metals`, `Fiber`, `Other`), and `unit` (1–20 chars); returns the created material with 201. |

## Team — `/api/v1/team`

Both routes require manager or super-admin access.

| Method and path | Behavior |
|---|---|
| `GET /collectors` | Returns collector profiles. A facility manager sees only collectors assigned to their facility; a super administrator sees all. |
| `POST /collectors` | Accepts `full_name` and `email`; super administrators must also supply `facility_id`, while managers are scoped to their own facility. Invites the user through Supabase Auth and creates a `COLLECTOR` profile. Returns `{ collector, invitation_sent: true }` with 201. |

## Administration — `/api/v1/admin`

All current endpoints require the `SUPER_ADMIN` role.

| Method and path | Behavior |
|---|---|
| `GET /facilities` | Returns facility records ordered by name. |
| `POST /facilities` | Accepts `name` (2–120 chars), optional `address` (up to 250 chars), and optional `contact_phone` (up to 40 chars). Returns the created facility with 201. |
| `GET /managers` | Returns profiles with the `MANAGER` role. |
| `POST /managers` | Accepts `full_name`, `email`, and an existing `facility_id`; sends a Supabase Auth invitation and creates a manager profile assigned to that facility. Returns `{ manager, invitation_sent: true }` with 201. |
| `POST /managers/assign` | Accepts an existing `manager_id` and `facility_id`; updates the manager profile and Auth app metadata. Returns `{ manager }`. |

## Marketplace — `/api/v1/marketplace` (partial)

| Method and path | Current behavior |
|---|---|
| `GET /listings` | Publicly returns active listings ordered newest first, with material name/unit and seller facility name. Search and category filtering currently happen in the frontend; the API has no query filters or pagination. |
| `POST /listings` | Manager or super admin. Accepts UUID `material_id`, positive numeric `quantity` and `asking_price`; managers use their assigned facility while super admins supply `seller_facility_id`. Returns `{ "listing": ... }` with 201. |
| `POST /listings/:id/bids` | Buyer only. Accepts positive numeric `bid_amount`, uses the authenticated profile as `buyer_id`, and accepts bids only for active listings. Returns `{ "bid": ... }` with 201; unknown listings return 404 and inactive listings return 409. |

Marketplace behavior is partial: the frontend retrieves live listings and buyers can submit bids, but there is no seller notification, bid review/status workflow, or transaction settlement.

## Health and ML service

The Express API exposes `GET /health` and returns `{ "status": "ok", "timestamp": "..." }`.

The separate FastAPI service exposes `GET /health`, `GET /materials`, and `GET /predict/{material_id}`. Prediction output contains the requested material ID and a fixed set of mock date/price/demand rows; it is not based on market history or a trained model.

## Planned contract gaps

The original requirements for server-side marketplace search, seller notifications, bid lifecycle, and data-backed analytics remain future work. The API does not currently expose the proposed `/api/v1/analytics` route, and no performance or notification latency has been measured.
