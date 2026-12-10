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
- [ ] Add automated coverage for role boundaries, invitations, facility assignment, and failure cleanup.

## Inventory

- [x] List materials and retrieve a material's current balance through the Express API.
- [x] Allow managers and super administrators to create material types.
- [x] Update material totals through the inventory-log database trigger.
- [ ] Scope balances and totals to a facility.
- [ ] Complete and verify intake submission, error handling, and mobile behavior.
- [ ] Add offline capture and retry/sync behavior.
- [ ] Connect realtime updates or document an accepted refresh behavior.

## Marketplace and analytics

- [x] Implement active listing retrieval, filters, and search.
- [ ] Fix and complete listing creation and bid submission; enforce role access and validate state transitions.
- [ ] Deliver seller notifications and transaction lifecycle behavior.
- [ ] Replace sample dashboard and marketplace values with persisted data.
- [ ] Connect prediction requests to market history and implement model evaluation.

## Release readiness

- [ ] Add automated backend, frontend, and ML checks for implemented behavior.
- [ ] Measure the stated sync, search, and notification targets.
- [ ] Audit the interface against the accessibility target.
- [ ] Configure and document production deployment and secrets.
