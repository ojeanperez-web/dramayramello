
-- Table for doctor availability slots
CREATE TABLE public.availability_slots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slot_date DATE NOT NULL,
  slot_time TIME NOT NULL,
  is_booked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(slot_date, slot_time)
);

ALTER TABLE public.availability_slots ENABLE ROW LEVEL SECURITY;

-- Admin can fully manage availability
CREATE POLICY "Admins can manage availability"
ON public.availability_slots
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Patients can view available slots
CREATE POLICY "Patients can view availability"
ON public.availability_slots
FOR SELECT
TO authenticated
USING (true);
