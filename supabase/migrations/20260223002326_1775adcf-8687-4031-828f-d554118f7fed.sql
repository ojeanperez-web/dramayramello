
-- Table to track consultation credits per patient
CREATE TABLE public.consultation_credits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  credit_type TEXT NOT NULL, -- 'online' or 'presencial'
  total INTEGER NOT NULL DEFAULT 1,
  used INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL, -- e.g. 'essencial', 'completo', 'cuidado_total', 'avulsa_online', 'avulsa_presencial'
  payment_id UUID REFERENCES public.payments(id),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT credit_type_check CHECK (credit_type IN ('online', 'presencial')),
  CONSTRAINT used_not_exceed_total CHECK (used <= total)
);

-- RLS
ALTER TABLE public.consultation_credits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage credits"
ON public.consultation_credits FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Patients can view own credits"
ON public.consultation_credits FOR SELECT
USING (EXISTS (
  SELECT 1 FROM patients WHERE patients.id = consultation_credits.patient_id AND patients.user_id = auth.uid()
));

CREATE POLICY "Patients can update own credits"
ON public.consultation_credits FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM patients WHERE patients.id = consultation_credits.patient_id AND patients.user_id = auth.uid()
));

-- Index for quick lookups
CREATE INDEX idx_credits_patient ON public.consultation_credits(patient_id);
CREATE INDEX idx_credits_expires ON public.consultation_credits(expires_at);
