# Implementation Tasks: RAMP

**Feature**: `001-mrf-inventory-marketplace`
**Status**: In progress
**Updated**: 2026-12-10

Checkboxes mark only work visible in the current repository; they do not imply automated verification.

## Foundation and access

- [x] Separate frontend, backend, ML service, and Supabase migration directories exist.
- [x] Create Supabase tables for facilities, profiles, materials, inventory logs, listings, bids, and market trends.
- [x] Add `SUPER_ADMIN` to the profile role constraint.
- [x] Implement Supabase sign-in and role-specific application workspaces.
- [x] Protect manager/super-admin material creation and team routes; protect platform administration routes as super-admin-only.
- [x] Add consistent authorization and input validation to inventory logging and marketplace routes.
- [x] Replace broad database read policies with policies scoped to role and facility.

## Facility and team administration

- [x] Allow super administrators to create facilities.
- [x] Allow super administrators to invite managers and assign existing managers to facilities.
- [x] Allow managers to view and invite collectors within their facility; allow super administrators to manage collectors across facilities.
- [x] Add initial backend tests for manager authorization, manager invitation, facility assignment, and profile-creation failure cleanup.
- [ ] Extend tests to cover super-admin/collector route boundaries, collector invitations, and remaining invitation failure paths.

## Inventory

- [x] List materials and retrieve a material's current balance through the Express API.
- [x] Allow managers and super administrators to create material types.
- [x] Update material totals through the inventory-log database trigger.
- [ ] Scope balances and totals to a facility.
- [ ] Complete and verify intake submission, error handling, and mobile behavior.
- [ ] Add offline capture and retry/sync behavior.
- [ ] Connect realtime updates or document an accepted refresh behavior.

## Marketplace and analytics

- [x] Retrieve active listings through the API and provide client-side filtering, search, and sorting.
- [x] Enforce role checks and input validation on listing creation and buyer bid API routes; connect buyer bid submission in the UI.
- [ ] Add manager listing-creation UI, marketplace API tests, and the remaining bid/listing state transitions.
- [ ] Deliver seller notifications and transaction lifecycle behavior.
- [x] Replace marketplace sample lots and metrics with persisted active listings.
- [ ] Replace dashboard and analytics sample metrics with persisted data.
- [ ] Connect prediction requests to market history and implement model evaluation.

## Release readiness

- [ ] Add automated backend, frontend, and ML checks for implemented behavior.
- [ ] Measure the stated sync, search, and notification targets.
- [ ] Audit the interface against the accessibility target.
- [ ] Configure and document production deployment and secrets.
