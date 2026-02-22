
-- Table for tracking payments linked to patients
CREATE TABLE public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID REFERENCES public.patients(id) ON DELETE SET NULL,
  user_id UUID,
  stripe_session_id TEXT NOT NULL UNIQUE,
  stripe_customer_email TEXT,
  product_name TEXT NOT NULL,
  price_id TEXT,
  amount_total INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'brl',
  status TEXT NOT NULL DEFAULT 'paid',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Admin can manage all payments
CREATE POLICY "Admins can manage payments"
ON public.payments
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Patients can view own payments
CREATE POLICY "Patients can view own payments"
ON public.payments
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Allow edge functions to insert payments (service role)
CREATE POLICY "Service can insert payments"
ON public.payments
FOR INSERT
TO service_role
WITH CHECK (true);

-- Allow edge functions to update payments (service role)
CREATE POLICY "Service can update payments"
ON public.payments
FOR UPDATE
TO service_role
USING (true);
