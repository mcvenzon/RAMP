-- Replace the initial broad authenticated-read policies with least-privilege
-- policies. The Express API uses the service-role key and is not constrained
-- by these policies; they protect direct authenticated Supabase access.

CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = (SELECT auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.current_app_facility_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT facility_id
  FROM public.profiles
  WHERE id = (SELECT auth.uid())
$$;

REVOKE ALL ON FUNCTION public.current_app_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_app_facility_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_app_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_app_facility_id() TO authenticated;

DROP POLICY IF EXISTS "Allow authenticated read all" ON public.facilities;
DROP POLICY IF EXISTS "Allow authenticated read all" ON public.materials;
DROP POLICY IF EXISTS "Allow authenticated read all" ON public.profiles;
DROP POLICY IF EXISTS "Allow authenticated read all" ON public.inventory_logs;
DROP POLICY IF EXISTS "Allow authenticated read all" ON public.marketplace_listings;
DROP POLICY IF EXISTS "Allow authenticated read all" ON public.bids;
DROP POLICY IF EXISTS "Allow authenticated read all" ON public.market_trends;

CREATE POLICY "Read own facility or all as super admin"
ON public.facilities
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND (
    (
      (SELECT public.current_app_role()) IN ('MANAGER', 'COLLECTOR')
      AND id = (SELECT public.current_app_facility_id())
    )
    OR (SELECT public.current_app_role()) = 'SUPER_ADMIN'
  )
);

CREATE POLICY "Read marketplace material metadata"
ON public.materials
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND (
    (SELECT public.current_app_role()) IN ('MANAGER', 'COLLECTOR', 'SUPER_ADMIN')
    OR (
      (SELECT public.current_app_role()) = 'BUYER'
      AND EXISTS (
        SELECT 1
        FROM public.marketplace_listings AS listing
        WHERE listing.material_id = materials.id
          AND listing.status = 'ACTIVE'
      )
    )
  )
);

-- Stock is currently global rather than facility-scoped. Do not expose that
-- aggregate through direct Supabase reads; inventory data is served by the API.
REVOKE SELECT ON TABLE public.materials FROM authenticated;
GRANT SELECT (id, name, category, unit, updated_at)
ON TABLE public.materials
TO authenticated;

CREATE POLICY "Read own profile or all profiles as super admin"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = (SELECT auth.uid())
  OR (SELECT public.current_app_role()) = 'SUPER_ADMIN'
);

CREATE POLICY "Read facility inventory logs"
ON public.inventory_logs
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND (
    (
      (SELECT public.current_app_role()) IN ('MANAGER', 'COLLECTOR')
      AND facility_id = (SELECT public.current_app_facility_id())
    )
    OR (SELECT public.current_app_role()) = 'SUPER_ADMIN'
  )
);

CREATE POLICY "Read active marketplace or own facility listings"
ON public.marketplace_listings
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND (
    (
      (SELECT public.current_app_role()) = 'BUYER'
      AND status = 'ACTIVE'
    )
    OR (
      (SELECT public.current_app_role()) IN ('MANAGER', 'COLLECTOR')
      AND seller_facility_id = (SELECT public.current_app_facility_id())
    )
    OR (SELECT public.current_app_role()) = 'SUPER_ADMIN'
  )
);

CREATE POLICY "Read own bids or bids on facility listings"
ON public.bids
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND (
    (
      (SELECT public.current_app_role()) = 'BUYER'
      AND buyer_id = (SELECT auth.uid())
    )
    OR (SELECT public.current_app_role()) = 'SUPER_ADMIN'
    OR (
      (SELECT public.current_app_role()) IN ('MANAGER', 'COLLECTOR')
      AND EXISTS (
        SELECT 1
        FROM public.marketplace_listings AS listing
        WHERE listing.id = bids.listing_id
          AND listing.seller_facility_id = (SELECT public.current_app_facility_id())
      )
    )
  )
);

CREATE POLICY "Read market trends as super admin"
ON public.market_trends
FOR SELECT
TO authenticated
USING (
  (SELECT auth.uid()) IS NOT NULL
  AND (SELECT public.current_app_role()) = 'SUPER_ADMIN'
);
