# Supabase and Local Configuration

This guide covers current Supabase setup for RAMP. Marketplace and analytics are not production-ready; see `plan.md` for implementation status.

## 1. Supabase project

Create a Supabase project and copy its project URL, publishable key, and secret key. The publishable key is for the frontend; keep the secret key private and use it only on the backend.

## 2. Environment files

Create `backend/.env`:

```env
PORT=3001
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=sb_secret_your_key
FRONTEND_URL=http://localhost:5173
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3001/api/v1
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

## 3. Database migrations

In the Supabase Dashboard SQL Editor, apply the files in `supabase/migrations/` in order:

1. `20260709_initial_schema.sql`
2. `20261125_super_admin.sql`
3. `20261210_role_scoped_read_policies.sql`

The repository does not include Supabase CLI project configuration; use the SQL Editor unless you separately configure/link a CLI project.

The read-policy migration has a disposable PostgreSQL integration fixture. Run it against a fresh, empty PostgreSQL 15 database (not a Supabase or production database):

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/role_scoped_read_policies.integration.sql
```

## 4. Authentication and roles

Configure the Supabase Auth providers and email delivery. Manager and collector creation sends invitations through Supabase Auth, so configure the allowed redirect URL to include the frontend origin.

The `profiles` table references `auth.users`; the migrations do not define an automatic profile-creation trigger. Profiles for invited accounts are created by the backend. Supported roles are `COLLECTOR`, `MANAGER`, `BUYER`, and `SUPER_ADMIN`.

To bootstrap the first super administrator, promote a trusted existing profile in the SQL Editor after both migrations have run. Replace the email below:

```sql
UPDATE public.profiles
SET role = 'SUPER_ADMIN', facility_id = NULL
WHERE email = 'admin@example.com';
```

Only super administrators can create facilities, invite managers, or assign existing manager accounts. Managers can invite collectors to their assigned facility.

## 5. Realtime and storage

The frontend does not currently subscribe to Supabase Realtime. Replication for `inventory_logs` or `bids` is not required for the current UI; configure it only as part of future realtime work.

The current application does not require a Storage bucket. Add one if listing image upload is implemented.
