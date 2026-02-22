-- Allow patients to update their own record (limited fields)
CREATE POLICY "Patients can update own record"
ON public.patients
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);