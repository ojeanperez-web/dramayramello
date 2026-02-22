
-- Create anamnesis table
CREATE TABLE public.anamnesis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  responses jsonb NOT NULL DEFAULT '{}',
  ai_summary text,
  ai_attention_points jsonb,
  ai_suggested_exams jsonb,
  completed_at timestamptz DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.anamnesis ENABLE ROW LEVEL SECURITY;

-- Patients can insert their own anamnesis
CREATE POLICY "Patients can insert own anamnesis"
ON public.anamnesis
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.patients
    WHERE patients.id = anamnesis.patient_id
    AND patients.user_id = auth.uid()
  )
);

-- Patients can view their own anamnesis
CREATE POLICY "Patients can view own anamnesis"
ON public.anamnesis
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.patients
    WHERE patients.id = anamnesis.patient_id
    AND patients.user_id = auth.uid()
  )
);

-- Patients can update their own anamnesis
CREATE POLICY "Patients can update own anamnesis"
ON public.anamnesis
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.patients
    WHERE patients.id = anamnesis.patient_id
    AND patients.user_id = auth.uid()
  )
);

-- Admins can manage all anamnesis
CREATE POLICY "Admins can manage anamnesis"
ON public.anamnesis
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Add anamnesis_completed flag to patients
ALTER TABLE public.patients ADD COLUMN anamnesis_completed boolean NOT NULL DEFAULT false;
