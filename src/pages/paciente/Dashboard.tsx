import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarPlus, Clock, FileText, Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface PatientData {
  id: string;
  full_name: string;
  program: string | null;
  program_start_date: string | null;
  allergies: string[] | null;
}

interface Appointment {
  id: string;
  appointment_type: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
}

interface Exam {
  id: string;
  exam_name: string;
  status: string;
  created_at: string;
}

const programLabels: Record<string, string> = {
  essencial: "Essencial",
  completo: "Completo",
  premium: "Premium",
  familia: "Família Integral",
  avulso: "Avulso",
};

const typeLabels: Record<string, string> = {
  avulsa: "Avulsa",
  programa: "Programa",
  familiar: "Familiar",
  arteterapia: "Arteterapia",
  retorno: "Retorno",
  telemedicina: "Telemedicina",
};

const statusColors: Record<string, string> = {
  pendente: "bg-yellow-500/20 text-yellow-400",
  normal: "bg-green-500/20 text-green-400",
  atencao: "bg-orange-500/20 text-orange-400",
  urgente: "bg-red-500/20 text-red-400",
};

export default function PacienteDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientData | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data: patientData } = await supabase
        .from("patients")
        .select("id, full_name, program, program_start_date, allergies, anamnesis_completed")
        .eq("user_id", user.id)
        .maybeSingle();

      if (patientData && !patientData.anamnesis_completed) {
        navigate("/paciente/anamnese", { replace: true });
        return;
      }

      if (patientData) {
        setPatient(patientData);

        const [apptRes, examRes] = await Promise.all([
          supabase
            .from("appointments")
            .select("id, appointment_type, scheduled_date, scheduled_time, status")
            .eq("patient_id", patientData.id)
            .gte("scheduled_date", new Date().toISOString().split("T")[0])
            .order("scheduled_date", { ascending: true })
            .limit(5),
          supabase
            .from("exams")
            .select("id, exam_name, status, created_at")
            .eq("patient_id", patientData.id)
            .order("created_at", { ascending: false })
            .limit(5),
        ]);

        setAppointments(apptRes.data || []);
        setExams(examRes.data || []);
      }
      setLoading(false);
    };
    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const firstName = patient?.full_name?.split(" ")[0] || "Paciente";

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold">Olá, {firstName}!</h1>
        <p className="text-muted-foreground mt-1">Bem-vindo(a) à sua área de saúde.</p>
      </div>

      {/* Program Card */}
      {patient?.program && patient.program !== "avulso" && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="flex items-center justify-between p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Heart className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Seu programa</p>
                <p className="text-lg font-serif font-semibold">{programLabels[patient.program] || patient.program}</p>
                {patient.program_start_date && (
                  <p className="text-xs text-muted-foreground">
                    Desde {format(new Date(patient.program_start_date), "dd/MM/yyyy")}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/paciente/agendamento">
          <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
            <CardContent className="flex items-center gap-4 p-5">
              <CalendarPlus className="w-8 h-8 text-primary" />
              <div>
                <p className="font-medium">Agendar Consulta</p>
                <p className="text-xs text-muted-foreground">Marque um horário</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/paciente/exames">
          <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
            <CardContent className="flex items-center gap-4 p-5">
              <FileText className="w-8 h-8 text-secondary" />
              <div>
                <p className="font-medium">Meus Exames</p>
                <p className="text-xs text-muted-foreground">Envie e acompanhe</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/paciente/historico">
          <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
            <CardContent className="flex items-center gap-4 p-5">
              <Clock className="w-8 h-8 text-muted-foreground" />
              <div>
                <p className="font-medium">Histórico</p>
                <p className="text-xs text-muted-foreground">Consultas e registros</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Appointments */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-serif">Próximas Consultas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {appointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma consulta agendada.</p>
            ) : (
              appointments.map((a) => (
                <div key={a.id} className="flex items-center justify-between p-3 rounded-lg bg-accent/50">
                  <div>
                    <p className="text-sm font-medium">{typeLabels[a.appointment_type] || a.appointment_type}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(a.scheduled_date + "T00:00:00"), "dd/MM/yyyy")} às {a.scheduled_time.slice(0, 5)}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-xs capitalize">{a.status}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Exams */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-serif">Exames Recentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {exams.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum exame enviado.</p>
            ) : (
              exams.map((e) => (
                <div key={e.id} className="flex items-center justify-between p-3 rounded-lg bg-accent/50">
                  <div>
                    <p className="text-sm font-medium">{e.exam_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(e.created_at), "dd/MM/yyyy")}
                    </p>
                  </div>
                  <Badge className={`text-xs ${statusColors[e.status] || ""}`}>
                    {e.status === "pendente" ? "Pendente" : e.status === "normal" ? "Normal" : e.status === "atencao" ? "Atenção" : "Urgente"}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
