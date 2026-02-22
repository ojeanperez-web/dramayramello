
-- Patients table
CREATE TABLE public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  cpf TEXT,
  phone TEXT,
  email TEXT,
  date_of_birth DATE,
  gender TEXT,
  address TEXT,
  program TEXT CHECK (program IN ('essencial', 'completo', 'premium', 'familia', 'avulso', NULL)),
  program_start_date DATE,
  allergies TEXT[],
  comorbidities TEXT[],
  observations TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage patients"
  ON public.patients FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Patients can view own record"
  ON public.patients FOR SELECT
  USING (auth.uid() = user_id);

CREATE TRIGGER update_patients_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Clinical records table
CREATE TABLE public.clinical_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
  record_type TEXT NOT NULL CHECK (record_type IN ('consulta', 'exame', 'conduta', 'arteterapia', 'observacao')),
  title TEXT NOT NULL,
  content TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.clinical_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage clinical records"
  ON public.clinical_records FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Patients can view own clinical records"
  ON public.clinical_records FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.patients
      WHERE patients.id = clinical_records.patient_id
        AND patients.user_id = auth.uid()
    )
  );

-- Appointments table
CREATE TABLE public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
  appointment_type TEXT NOT NULL CHECK (appointment_type IN ('avulsa', 'programa', 'familiar', 'arteterapia', 'retorno', 'telemedicina')),
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 60,
  status TEXT NOT NULL DEFAULT 'agendada' CHECK (status IN ('agendada', 'confirmada', 'realizada', 'cancelada', 'faltou')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage appointments"
  ON public.appointments FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Patients can view own appointments"
  ON public.appointments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.patients
      WHERE patients.id = appointments.patient_id
        AND patients.user_id = auth.uid()
    )
  );

CREATE TRIGGER update_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Exams table
CREATE TABLE public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
  exam_name TEXT NOT NULL,
  file_url TEXT,
  file_name TEXT,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'normal', 'atencao', 'urgente')),
  patient_summary TEXT,
  full_interpretation TEXT,
  cids TEXT[],
  uploaded_by UUID REFERENCES auth.users(id),
  analyzed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage exams"
  ON public.exams FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Patients can view own exams"
  ON public.exams FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.patients
      WHERE patients.id = exams.patient_id
        AND patients.user_id = auth.uid()
    )
  );

CREATE TRIGGER update_exams_updated_at
  BEFORE UPDATE ON public.exams
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for exams
INSERT INTO storage.buckets (id, name, public) VALUES ('exams', 'exams', false);

CREATE POLICY "Admins can manage exam files"
  ON storage.objects FOR ALL
  USING (bucket_id = 'exams' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Patients can upload own exam files"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'exams' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Patients can view own exam files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'exams' AND auth.uid()::text = (storage.foldername(name))[1]);
