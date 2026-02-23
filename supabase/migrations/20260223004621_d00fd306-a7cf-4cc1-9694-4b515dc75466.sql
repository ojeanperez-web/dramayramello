
CREATE POLICY "Patients can insert own exams"
ON public.exams
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM patients
    WHERE patients.id = exams.patient_id
    AND patients.user_id = auth.uid()
  )
);
