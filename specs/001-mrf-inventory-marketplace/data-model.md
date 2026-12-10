# Data Model: RAMP

**Feature**: `001-mrf-inventory-marketplace`
**Status**: Current schema summary
**Source of truth**: `supabase/migrations/20260709_initial_schema.sql`, `supabase/migrations/20261125_super_admin.sql`, and `supabase/migrations/20261210_role_scoped_read_policies.sql`

## Implemented tables

### `profiles`

Supabase Auth profile keyed by `auth.users.id`. Stores unique `email`, required `full_name`, `role`, optional `facility_id` referencing `facilities`, and `created_at`. Allowed roles are `COLLECTOR`, `MANAGER`, `BUYER`, and `SUPER_ADMIN` (the last was added by the second migration). The backend and frontend read this role for access and workspace selection.

### `facilities`

Stores `id`, `name`, optional geographic `location`, `address`, `contact_phone`, and `created_at`. Super administrators can create facilities and assign manager accounts to them.

### `materials`

Stores `id`, `name`, `category`, `current_stock_weight` (decimal, default 0), `unit` (default `kg`), and `updated_at`. The stock total is currently attached to a material globally, not to a facility.

### `inventory_logs`

Stores `id`, `material_id`, `facility_id`, `user_id`, `change_amount`, `transaction_type` (`INCOMING`, `OUTGOING`, `ADJUSTMENT`), `timestamp`, and `created_at`. An insert trigger adds incoming amounts, subtracts outgoing amounts, and sets the stock total to the adjustment amount.

### `marketplace_listings`

Stores `id`, `seller_facility_id`, `material_id`, positive `quantity`, positive `asking_price`, `status` (`ACTIVE`, `PENDING`, `SOLD`, `EXPIRED`, default `ACTIVE`), and `created_at`.

### `bids`

Stores `id`, `listing_id`, `buyer_id`, positive `bid_amount`, `status` (`ACTIVE`, `ACCEPTED`, `REJECTED`, default `ACTIVE`), and `created_at`.

### `market_trends`

Stores `id`, `material_id`, `avg_price`, optional `demand_index` constrained to 0 through 1, and required `timestamp`. The current ML service does not read this table; it returns fixed mock predictions.

## Relationships

- A profile may belong to a facility; a facility can have multiple profiles, inventory logs, and listings.
- A material can have many inventory logs, listings, and market trend rows.
- A listing can have many bids; each bid belongs to a profile acting as buyer.

## Current limitations

- Direct authenticated reads are scoped by role and facility in `20261210_role_scoped_read_policies.sql`. Profiles are self-readable except to super administrators; managers and collectors see their facility's inventory logs and listings; buyers see active listings and their material metadata; bids are limited to the buyer, the seller facility, or a super administrator. Market trends are super-admin-only. No direct authenticated write policies are defined.
- The Express backend uses the Supabase service-role key and bypasses RLS, so its route-level authorization remains essential. The direct Supabase client cannot read `materials.current_stock_weight`, because it is still a global total rather than a facility-scoped balance.
- Stock is not partitioned by facility, so the current `materials.current_stock_weight` cannot represent independent balances for multiple facilities.
- The schema has no transaction settlement, notifications, offline queue, or prediction-history table.
- `profiles` creation and role assignment are managed by account flows; the migrations shown do not create an automatic profile trigger.
