# ML Service

**Feature**: `001-mrf-inventory-marketplace`
**Status**: Mock prediction API

This FastAPI service is a standalone placeholder for RAMP analytics. It currently serves a health check, a fixed material-name list, and fixed sample prediction rows. It does not read Supabase data or run a trained model; the returned values must not be presented as live forecasts.

## Endpoints

- `GET /health` — returns service health.
- `GET /materials` — returns a fixed list of sample material names.
- `GET /predict/{material_id}` — returns a fixed list of mock dates, prices, and demand indexes for the requested ID.

The service listens on port `8000` when run directly. Dependencies are listed in `requirements.txt`; container startup is defined in `Dockerfile`.

## Remaining work

Choose and document the historical data source, implement inference, validate model accuracy against held-out data, and connect the frontend analytics view to returned data before treating predictions as operational.
