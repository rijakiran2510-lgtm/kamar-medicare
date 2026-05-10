-- Grant execute on has_role to authenticated and anon roles
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, anon;

-- Relax medicines policies: allow any authenticated user (admin or staff) to manage medicines
DROP POLICY IF EXISTS "Admins insert medicines" ON public.medicines;
DROP POLICY IF EXISTS "Admins update medicines" ON public.medicines;
DROP POLICY IF EXISTS "Admins delete medicines" ON public.medicines;

CREATE POLICY "Authenticated insert medicines"
  ON public.medicines FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated update medicines"
  ON public.medicines FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated delete medicines"
  ON public.medicines FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);
