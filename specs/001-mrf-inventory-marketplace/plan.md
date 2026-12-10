# Implementation Plan: RAMP Inventory and Marketplace

**Branch**: `001-mrf-inventory-marketplace` | **Updated**: 2026-12-10 | **Spec**: `specs/001-mrf-inventory-marketplace/spec.md`

## Summary

RAMP is a React/TypeScript web application with an Express API, Supabase Auth/PostgreSQL, and a separate FastAPI service. Current implemented flows include role-specific workspaces, facility administration, manager assignment/invitation, collector invitations, materials inventory reads and material creation, and role-checked inventory and marketplace writes. The marketplace retrieves active listings and accepts buyer bids, but seller notifications and transaction lifecycle are incomplete; analytics still use illustrative values and the ML endpoint returns fixed mock predictions. The feature remains in progress.

## Technical Context

- **Language/runtime**: React 18 and TypeScript; Node.js ES modules; Python/FastAPI (see `ml-service/requirements.txt`).
- **Main dependencies**: Express, Supabase JS, Vite, Tailwind CSS, FastAPI.
- **Storage**: Supabase PostgreSQL.
- **Checks declared**: Backend package declares Jest. Frontend exposes TypeScript/Vite build and lint scripts. No Vitest or pytest setup is present in project manifests.
- **Target**: Responsive web application.
- **Performance targets**: Mobile sync under 2 seconds; marketplace search under 500 ms. These are not yet measured.
- **Security constraint**: Keep Supabase secret credentials server-side. Direct authenticated database reads use role/facility-scoped RLS policies; route-level checks remain necessary because the backend service-role client bypasses RLS. Material reads and listing retrieval remain public API routes.
- **Scale**: Multiple facilities can be administered, but stock totals are currently stored globally per material. Facility-level inventory isolation and marketplace scale remain unresolved.

## Architecture and Structure

The repository keeps independently runnable frontend, backend, and ML service directories, with SQL migrations in the root `supabase/migrations/` directory.

```text
backend/src/{api,middleware,services}/
frontend/src/{components,contexts,services,views}/
ml-service/{main.py,requirements.txt}
supabase/migrations/
```

## Implementation Status

- **Implemented**: Supabase authentication, role workspaces (`SUPER_ADMIN`, `MANAGER`, `BUYER`, `COLLECTOR`), role-checked facility and manager administration, manager and collector invitations, collector listing, role/facility-scoped direct-read RLS policies, inventory material listing and creation, inventory balance lookup, role-checked and validated intake/listing/bid writes, and mock ML health/prediction endpoints.
- **Partial or illustrative**: Offline and realtime intake behavior; dashboard metrics and analytics contain illustrative values. Marketplace retrieval and bid submission are connected, but notifications and transaction lifecycle are not implemented.
- **Not implemented or not verified**: Offline sync, realtime subscriptions, complete marketplace workflows, data-backed analytics, model evaluation, performance targets, and WCAG conformance.

Migration SQL under `supabase/migrations/` is the source of truth for the database shape. See `data-model.md` for the schema summary and known limitations.

## Guardrails

- The interface is intended to be mobile-first and meet WCAG 2.1 AA; conformance has not been audited.
- Sync and search targets are documented requirements; they have not been measured.
- Keep the frontend, Express API, Supabase database, and Python prediction service in their current repository boundaries.
