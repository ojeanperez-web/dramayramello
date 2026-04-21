-- 1. Update handle_new_user to also create a patient record
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _full_name text;
  _phone text;
  _patient_id uuid;
BEGIN
  _full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email);
  _phone := NEW.raw_user_meta_data->>'phone';

  -- profile
  INSERT INTO public.profiles (user_id, full_name, phone)
  VALUES (NEW.id, _full_name, _phone)
  ON CONFLICT DO NOTHING;

  -- role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'patient')
  ON CONFLICT DO NOTHING;

  -- patient record (only if not exists)
  IF NOT EXISTS (SELECT 1 FROM public.patients WHERE user_id = NEW.id) THEN
    INSERT INTO public.patients (user_id, full_name, email, phone)
    VALUES (NEW.id, _full_name, NEW.email, _phone)
    RETURNING id INTO _patient_id;

    -- link any pending payments by email
    IF NEW.email IS NOT NULL THEN
      UPDATE public.payments
      SET patient_id = _patient_id, user_id = NEW.id
      WHERE stripe_customer_email = NEW.email
        AND patient_id IS NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- 2. Make sure the trigger exists on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 3. Backfill: create patient rows for existing users that don't have one
INSERT INTO public.patients (user_id, full_name, email, phone)
SELECT
  u.id,
  COALESCE(p.full_name, u.email),
  u.email,
  p.phone
FROM auth.users u
LEFT JOIN public.profiles p ON p.user_id = u.id
LEFT JOIN public.patients pat ON pat.user_id = u.id
WHERE pat.id IS NULL;

-- 4. Backfill: link pending payments by email to newly created patients
UPDATE public.payments pay
SET patient_id = pat.id, user_id = pat.user_id
FROM public.patients pat
WHERE pay.patient_id IS NULL
  AND pay.stripe_customer_email IS NOT NULL
  AND pay.stripe_customer_email = pat.email;