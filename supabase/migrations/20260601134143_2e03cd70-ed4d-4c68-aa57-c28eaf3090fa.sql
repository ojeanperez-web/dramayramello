
-- 1) user_roles: restrictive policy to prevent self-escalation. Only service_role/admins may insert/update/delete.
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;

CREATE POLICY "Admins can select roles"
ON public.user_roles
FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert roles"
ON public.user_roles
FOR INSERT TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update roles"
ON public.user_roles
FOR UPDATE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete roles"
ON public.user_roles
FOR DELETE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Restrictive policy: block all anonymous/authenticated mutations except via admin/service_role
CREATE POLICY "Block non-admin role mutations"
ON public.user_roles
AS RESTRICTIVE
FOR ALL TO authenticated, anon
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- 2) consultation_credits: scope to authenticated only
DROP POLICY IF EXISTS "Admins can manage credits" ON public.consultation_credits;
DROP POLICY IF EXISTS "Patients can view own credits" ON public.consultation_credits;
DROP POLICY IF EXISTS "Patients can update own credits" ON public.consultation_credits;

CREATE POLICY "Admins can manage credits"
ON public.consultation_credits
FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Patients can view own credits"
ON public.consultation_credits
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.patients WHERE patients.id = consultation_credits.patient_id AND patients.user_id = auth.uid()));

CREATE POLICY "Patients can update own credits"
ON public.consultation_credits
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.patients WHERE patients.id = consultation_credits.patient_id AND patients.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.patients WHERE patients.id = consultation_credits.patient_id AND patients.user_id = auth.uid()));

-- 3) exams INSERT -> authenticated
DROP POLICY IF EXISTS "Patients can insert own exams" ON public.exams;
CREATE POLICY "Patients can insert own exams"
ON public.exams
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.patients WHERE patients.id = exams.patient_id AND patients.user_id = auth.uid()));

-- 4) patients UPDATE -> authenticated
DROP POLICY IF EXISTS "Patients can update own record" ON public.patients;
CREATE POLICY "Patients can update own record"
ON public.patients
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 5) appointments INSERT -> authenticated
DROP POLICY IF EXISTS "Patients can create own appointments" ON public.appointments;
CREATE POLICY "Patients can create own appointments"
ON public.appointments
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.patients WHERE patients.id = appointments.patient_id AND patients.user_id = auth.uid()));

-- 6) storage policies for exams bucket -> authenticated only
DROP POLICY IF EXISTS "Admins can manage exam files" ON storage.objects;
DROP POLICY IF EXISTS "Patients can upload own exam files" ON storage.objects;
DROP POLICY IF EXISTS "Patients can view own exam files" ON storage.objects;

CREATE POLICY "Admins can manage exam files"
ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'exams' AND has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (bucket_id = 'exams' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Patients can upload own exam files"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'exams' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Patients can view own exam files"
ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'exams' AND (auth.uid())::text = (storage.foldername(name))[1]);
