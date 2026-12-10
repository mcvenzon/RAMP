# Research Notes: RAMP

**Feature**: `001-mrf-inventory-marketplace`
**Status**: Decisions recorded from the current codebase
**Updated**: 2026-12-10

## Authentication and roles

**Current decision**: Supabase Auth provides sign-in and invitations. Application roles and facility assignment are stored in `profiles`; the frontend reads the profile role to select a workspace, while protected Express routes verify the access token and look up the profile role. Manager and super-admin route guards are implemented in `backend/src/middleware/requireManager.js`.

**Current limitation**: The new role-scoped RLS policies constrain direct authenticated Supabase reads, but the Express service-role client bypasses RLS. Route-level checks therefore remain essential for API access. Material reads and listing retrieval are still public API routes, and direct authenticated write policies are not defined.

## Database and synchronization

**Current decision**: Supabase PostgreSQL is the shared store, with SQL migrations in `supabase/migrations/`. A database trigger updates `materials.current_stock_weight` when an inventory log is inserted.

**Current limitation**: No frontend Supabase Realtime subscriptions or offline queue are implemented. While the quickstart lists tables that may be enabled for Realtime, enabling replication does not itself connect the UI. Material stock is global per material rather than facility-scoped.

## ML integration

**Current decision**: Keep the Python/FastAPI service separately deployable from the Express API.

**Current limitation**: `/predict/{material_id}` returns static mock values and does not load historical rows from `market_trends` or run a trained model. The frontend analytics charts use illustrative values. No accuracy evaluation is currently possible from the implementation.

## Deployment and local setup

**Current decision**: The repository contains separate frontend, backend, ML service, and Supabase migration directories, with Dockerfiles and a root `docker-compose.yml` for local/container workflows. Frontend API and Supabase URLs are configured with `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`; backend Supabase access uses `SUPABASE_URL` and `SUPABASE_SECRET_KEY`.

**Current limitation**: No CI/CD workflow or hosted-provider configuration is present in the repository. Supabase Auth email delivery and redirect URLs must be configured for manager and collector invitations.

## Deferred decisions

- Marketplace listing lifecycle, authorization, and notification delivery.
- Facility-scoped inventory balance model and migration path.
- Realtime versus refresh/polling for live inventory and bids.
- Historical data source, prediction model, retraining, and evaluation methodology.
- Hosting provider and production deployment architecture.
