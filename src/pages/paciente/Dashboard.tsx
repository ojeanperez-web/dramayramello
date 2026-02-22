import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarPlus, Clock, FileText, Heart, ClipboardList, Lock, Bot } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface PatientData {
  id: string;
  full_name: string;
  program: string | null;
  program_start_date: string | null;
  allergies: string[] | null;
  anamnesis_completed: boolean;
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

  const anamnesisCompleted = patient?.anamnesis_completed ?? false;

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data: patientData } = await supabase
        .from("patients")
        .select("id, full_name, program, program_start_date, allergies, anamnesis_completed")
        .eq("user_id", user.id)
        .maybeSingle();

      if (patientData) {
        setPatient(patientData);

        if (patientData.anamnesis_completed) {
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

      {/* Anamnese banner when not completed */}
      {!anamnesisCompleted && (
        <Card className="border-primary/40 bg-primary/5">
          <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-serif font-semibold text-lg">Preencha sua Anamnese</p>
              <p className="text-sm text-muted-foreground">
                Para liberar todas as funcionalidades, complete o questionário de saúde. Leva cerca de 10 minutos.
              </p>
            </div>
            <Link to="/paciente/anamnese">
              <button className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors">
                Preencher Agora
              </button>
            </Link>
          </CardContent>
        </Card>
      )}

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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Anamnese button - always clickable */}
        <Link to="/paciente/anamnese">
          <Card className={cn(
            "transition-colors cursor-pointer h-full",
            anamnesisCompleted
              ? "hover:border-primary/50"
              : "border-primary/50 ring-1 ring-primary/30"
          )}>
            <CardContent className="flex items-center gap-4 p-5">
              <ClipboardList className={cn("w-8 h-8", anamnesisCompleted ? "text-muted-foreground" : "text-primary")} />
              <div>
                <p className="font-medium">Anamnese</p>
                <p className="text-xs text-muted-foreground">
                  {anamnesisCompleted ? "Visualizar respostas" : "Preencher agora"}
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Other actions - gated */}
        {[
          { to: "/paciente/agendamento", icon: CalendarPlus, label: "Agendar Consulta", sub: "Marque um horário", color: "text-primary" },
          { to: "/paciente/exames", icon: FileText, label: "Meus Exames", sub: "Envie e acompanhe", color: "text-secondary" },
          { to: "/paciente/historico", icon: Clock, label: "Histórico", sub: "Consultas e registros", color: "text-muted-foreground" },
          { to: "/paciente/amelia", icon: Bot, label: "Falar com Amélia", sub: "Acolhimento e orientação", color: "text-primary" },
        ].map((item) =>
          anamnesisCompleted ? (
            <Link key={item.to} to={item.to}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardContent className="flex items-center gap-4 p-5">
                  <item.icon className={cn("w-8 h-8", item.color)} />
                  <div>
                    <p className="font-medium">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.sub}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ) : (
            <div key={item.to} className="relative">
              <Card className="opacity-50 cursor-not-allowed h-full">
                <CardContent className="flex items-center gap-4 p-5">
                  <item.icon className="w-8 h-8 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.sub}</p>
                  </div>
                  <Lock className="w-4 h-4 text-muted-foreground ml-auto" />
                </CardContent>
              </Card>
            </div>
          )
        )}
      </div>

      {/* Content sections - only show when anamnese completed */}
      {anamnesisCompleted && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
      )}
    </div>
  );
}
