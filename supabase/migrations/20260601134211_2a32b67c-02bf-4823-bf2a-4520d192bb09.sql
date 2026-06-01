
-- Replace the over-broad restrictive policy. Allow SELECT freely (regular SELECT policies still apply),
-- but block non-admin INSERT/UPDATE/DELETE.
DROP POLICY IF EXISTS "Block non-admin role mutations" ON public.user_roles;

CREATE POLICY "Only admins can insert roles"
ON public.user_roles
AS RESTRICTIVE
FOR INSERT TO authenticated, anon
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can update roles"
ON public.user_roles
AS RESTRICTIVE
FOR UPDATE TO authenticated, anon
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins can delete roles"
ON public.user_roles
AS RESTRICTIVE
FOR DELETE TO authenticated, anon
USING (has_role(auth.uid(), 'admin'::app_role));
