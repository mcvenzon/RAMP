-- Run with psql against a fresh, empty disposable PostgreSQL 15 database:
-- psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/role_scoped_read_policies.integration.sql
-- This fixture supplies the small subset of Supabase auth/schema behavior used
-- by the migration; it is not intended for a production Supabase project.

CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO authenticated;

CREATE FUNCTION auth.uid()
RETURNS UUID
LANGUAGE SQL
STABLE
AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID
$$;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;

CREATE FUNCTION auth.role()
RETURNS TEXT
LANGUAGE SQL
STABLE
AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.role', true), '')
$$;
GRANT EXECUTE ON FUNCTION auth.role() TO authenticated;

CREATE TABLE public.facilities (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  facility_id UUID REFERENCES public.facilities(id)
);
CREATE TABLE public.materials (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT,
  current_stock_weight NUMERIC NOT NULL DEFAULT 0,
  unit TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE public.inventory_logs (
  id UUID PRIMARY KEY,
  facility_id UUID NOT NULL REFERENCES public.facilities(id),
  material_id UUID NOT NULL REFERENCES public.materials(id)
);
CREATE TABLE public.marketplace_listings (
  id UUID PRIMARY KEY,
  seller_facility_id UUID NOT NULL REFERENCES public.facilities(id),
  material_id UUID NOT NULL REFERENCES public.materials(id),
  status TEXT NOT NULL
);
CREATE TABLE public.bids (
  id UUID PRIMARY KEY,
  listing_id UUID NOT NULL REFERENCES public.marketplace_listings(id),
  buyer_id UUID NOT NULL REFERENCES public.profiles(id)
);
CREATE TABLE public.market_trends (
  id UUID PRIMARY KEY,
  material_id UUID NOT NULL REFERENCES public.materials(id)
);

ALTER TABLE public.facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_trends ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.facilities, public.profiles, public.materials,
  public.inventory_logs, public.marketplace_listings, public.bids,
  public.market_trends TO authenticated;

CREATE POLICY "Allow authenticated read all" ON public.facilities
  FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Allow authenticated read all" ON public.profiles
  FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Allow authenticated read all" ON public.materials
  FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Allow authenticated read all" ON public.inventory_logs
  FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Allow authenticated read all" ON public.marketplace_listings
  FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Allow authenticated read all" ON public.bids
  FOR SELECT USING (auth.role() IS NOT NULL);
CREATE POLICY "Allow authenticated read all" ON public.market_trends
  FOR SELECT USING (auth.role() IS NOT NULL);

\ir ../migrations/20261210_role_scoped_read_policies.sql

INSERT INTO public.facilities (id, name) VALUES
  ('10000000-0000-4000-8000-000000000001', 'North MRF'),
  ('10000000-0000-4000-8000-000000000002', 'South MRF'),
  ('10000000-0000-4000-8000-000000000003', 'East MRF');
INSERT INTO public.profiles (id, email, full_name, role, facility_id) VALUES
  ('20000000-0000-4000-8000-000000000001', 'manager@example.com', 'Manager', 'MANAGER', '10000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002', 'collector@example.com', 'Collector', 'COLLECTOR', '10000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000003', 'buyer@example.com', 'Buyer', 'BUYER', '10000000-0000-4000-8000-000000000003'),
  ('20000000-0000-4000-8000-000000000004', 'admin@example.com', 'Admin', 'SUPER_ADMIN', NULL);
INSERT INTO public.materials (id, name, category, current_stock_weight, unit) VALUES
  ('30000000-0000-4000-8000-000000000001', 'PET', 'Plastics', 900, 'kg'),
  ('30000000-0000-4000-8000-000000000002', 'Paper', 'Fiber', 500, 'kg');
INSERT INTO public.inventory_logs (id, facility_id, material_id) VALUES
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000002');
INSERT INTO public.marketplace_listings (id, seller_facility_id, material_id, status) VALUES
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'ACTIVE'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 'ACTIVE'),
  ('50000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002', 'SOLD');
INSERT INTO public.bids (id, listing_id, buyer_id) VALUES
  ('60000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003'),
  ('60000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003'),
  ('60000000-0000-4000-8000-000000000003', '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001');
INSERT INTO public.market_trends (id, material_id) VALUES
  ('70000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002');

SET ROLE authenticated;

SELECT set_config('request.jwt.claim.role', 'authenticated', false);
SELECT set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000001', false);
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.profiles) <> 1 THEN RAISE EXCEPTION 'manager profile scope failed'; END IF;
  IF (SELECT COUNT(*) FROM public.facilities) <> 1 THEN RAISE EXCEPTION 'manager facility scope failed'; END IF;
  IF (SELECT COUNT(*) FROM public.inventory_logs) <> 1 THEN RAISE EXCEPTION 'manager inventory scope failed'; END IF;
  IF (SELECT COUNT(*) FROM public.marketplace_listings) <> 2 THEN RAISE EXCEPTION 'manager can read another facility listing'; END IF;
  IF (SELECT COUNT(*) FROM public.bids) <> 1 THEN
    RAISE EXCEPTION 'manager bid scope failed: %', (SELECT COUNT(*) FROM public.bids);
  END IF;
  IF (SELECT COUNT(*) FROM public.market_trends) <> 0 THEN RAISE EXCEPTION 'manager can read global market trends'; END IF;
  IF (SELECT COUNT(*) FROM public.materials) <> 2 THEN RAISE EXCEPTION 'manager material metadata visibility failed'; END IF;
  IF has_column_privilege(current_user, 'public.materials', 'current_stock_weight', 'SELECT') THEN
    RAISE EXCEPTION 'global stock balance is exposed to authenticated users';
  END IF;
END
$$;

SELECT set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000003', false);
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.profiles) <> 1 THEN RAISE EXCEPTION 'buyer profile scope failed'; END IF;
  IF (SELECT COUNT(*) FROM public.facilities) <> 0 THEN RAISE EXCEPTION 'buyer can read facility records'; END IF;
  IF (SELECT COUNT(*) FROM public.inventory_logs) <> 0 THEN RAISE EXCEPTION 'buyer can read inventory logs'; END IF;
  IF (SELECT COUNT(*) FROM public.marketplace_listings) <> 2 THEN RAISE EXCEPTION 'buyer can read inactive listings'; END IF;
  IF (SELECT COUNT(*) FROM public.bids) <> 2 THEN RAISE EXCEPTION 'buyer bid ownership scope failed'; END IF;
  IF (SELECT COUNT(*) FROM public.materials) <> 2 THEN RAISE EXCEPTION 'buyer active listing material metadata is unavailable'; END IF;
  IF (SELECT COUNT(*) FROM public.market_trends) <> 0 THEN RAISE EXCEPTION 'buyer can read global market trends'; END IF;
END
$$;

SELECT set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000002', false);
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.profiles) <> 1 THEN RAISE EXCEPTION 'collector profile scope failed'; END IF;
  IF (SELECT COUNT(*) FROM public.facilities) <> 1 THEN RAISE EXCEPTION 'collector facility scope failed'; END IF;
  IF (SELECT COUNT(*) FROM public.inventory_logs) <> 1 THEN RAISE EXCEPTION 'collector inventory scope failed'; END IF;
  IF (SELECT COUNT(*) FROM public.marketplace_listings) <> 2 THEN RAISE EXCEPTION 'collector can read another facility listing'; END IF;
  IF (SELECT COUNT(*) FROM public.market_trends) <> 0 THEN RAISE EXCEPTION 'collector can read global market trends'; END IF;
END
$$;

SELECT set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000004', false);
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.profiles) <> 4 THEN RAISE EXCEPTION 'super-admin profile access failed'; END IF;
  IF (SELECT COUNT(*) FROM public.facilities) <> 3 THEN RAISE EXCEPTION 'super-admin facility access failed'; END IF;
  IF (SELECT COUNT(*) FROM public.inventory_logs) <> 3 THEN RAISE EXCEPTION 'super-admin inventory access failed'; END IF;
  IF (SELECT COUNT(*) FROM public.marketplace_listings) <> 3 THEN RAISE EXCEPTION 'super-admin listing access failed'; END IF;
  IF (SELECT COUNT(*) FROM public.bids) <> 3 THEN RAISE EXCEPTION 'super-admin bid access failed'; END IF;
  IF (SELECT COUNT(*) FROM public.market_trends) <> 2 THEN RAISE EXCEPTION 'super-admin trend access failed'; END IF;
END
$$;

RESET ROLE;
