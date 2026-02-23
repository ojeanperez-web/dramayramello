
CREATE POLICY "Patients can create own appointments"
ON public.appointments FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM patients
    WHERE patients.id = appointments.patient_id
      AND patients.user_id = auth.uid()
  )
);
