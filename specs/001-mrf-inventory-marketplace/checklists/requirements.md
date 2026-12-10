# Specification and Implementation Status: RAMP

**Purpose**: Track requirement clarity and distinguish specified behavior from delivered behavior.
**Updated**: 2026-12-10
**Feature**: [spec.md](../spec.md)

## Specification quality

- [x] User roles and core scenarios are documented, including super-administrator facility/account setup.
- [x] Requirements and success criteria are written down.
- [ ] Validate proposed marketplace, offline, realtime, performance, and analytics requirements against product decisions before treating them as committed scope.

## Implementation evidence

- [x] Supabase Auth/profile roles include `SUPER_ADMIN`, `MANAGER`, `BUYER`, and `COLLECTOR`.
- [x] Super-admin facility creation, manager invitations/assignment, and manager/collector route guards are present in source.
- [x] Inventory material listing/creation and a stock-update database trigger are present.
- [x] Marketplace active listing retrieval and buyer bid submission are connected to the API.
- [ ] Seller notifications and the bid/transaction lifecycle operate end to end.
- [ ] Offline intake queue and realtime frontend updates are implemented.
- [ ] Predictive charts use historical/project data rather than illustrative values and static mock predictions.
- [ ] WCAG conformance and stated performance/success targets have evidence from audits or measurements.

## Notes

Unchecked implementation items are gaps, not claims that the requirement is unnecessary. See [tasks.md](../tasks.md) for the remaining work and [plan.md](../plan.md) for the current architecture and status.
