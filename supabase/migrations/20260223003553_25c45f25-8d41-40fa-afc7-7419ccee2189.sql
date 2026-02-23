
ALTER TABLE public.appointments DROP CONSTRAINT appointments_appointment_type_check;

ALTER TABLE public.appointments ADD CONSTRAINT appointments_appointment_type_check
CHECK (appointment_type = ANY (ARRAY['avulsa','programa','familiar','arteterapia','retorno','telemedicina','online','presencial']));
