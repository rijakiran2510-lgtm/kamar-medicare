DROP POLICY IF EXISTS "Authenticated update medicines" ON public.medicines;
DROP POLICY IF EXISTS "Authenticated delete medicines" ON public.medicines;

CREATE POLICY "Admins or creator update medicines"
ON public.medicines
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR created_by = auth.uid())
WITH CHECK (public.has_role(auth.uid(), 'admin') OR created_by = auth.uid());

CREATE POLICY "Admins or creator delete medicines"
ON public.medicines
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR created_by = auth.uid());