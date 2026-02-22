import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarPlus, Clock, FileText, Heart, ClipboardList, Lock, Bot, ArrowRight, Sparkles } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";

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
  pendente: "bg-accent text-muted-foreground",
  normal: "bg-secondary/10 text-secondary",
  atencao: "bg-primary/10 text-primary",
  urgente: "bg-destructive/10 text-destructive",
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

  const quickActions = [
    { to: "/paciente/anamnese", icon: ClipboardList, label: "Anamnese", sub: anamnesisCompleted ? "Visualizar respostas" : "Preencher agora", gated: false },
    { to: "/paciente/agendamento", icon: CalendarPlus, label: "Agendar Consulta", sub: "Marque um horário", gated: true },
    { to: "/paciente/exames", icon: FileText, label: "Meus Exames", sub: "Envie e acompanhe", gated: true },
    { to: "/paciente/historico", icon: Clock, label: "Histórico", sub: "Consultas e registros", gated: true },
    { to: "/paciente/amelia", icon: Bot, label: "Falar com Amélia", sub: "Acolhimento e orientação", gated: true },
  ];

  return (
    <div className="relative min-h-full">
      {/* Subtle pattern background */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--foreground)) 1px, transparent 0)`,
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative p-6 md:p-8 max-w-5xl mx-auto space-y-8">
        {/* Welcome header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <p className="text-sm text-muted-foreground mb-1">Bem-vindo(a) de volta</p>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-foreground">
            Olá, {firstName} <span className="inline-block animate-[wave_1.5s_ease-in-out]">👋</span>
          </h1>
          <p className="text-muted-foreground mt-2 text-sm max-w-md">
            Aqui você acompanha sua saúde com carinho e cuidado. Estamos juntos nessa jornada.
          </p>
        </motion.div>

        {/* Anamnese banner when not completed */}
        {!anamnesisCompleted && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10 shadow-sm">
              <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                  <ClipboardList className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-serif font-semibold text-lg text-foreground">Preencha sua Anamnese</p>
                  <p className="text-sm text-muted-foreground">
                    Para liberar todas as funcionalidades, complete o questionário de saúde. Leva cerca de 10 minutos.
                  </p>
                </div>
                <Link to="/paciente/anamnese">
                  <button className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-sm">
                    Preencher Agora
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Program Card */}
        {patient?.program && patient.program !== "avulso" && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card className="bg-gradient-to-br from-secondary/5 to-secondary/10 border-secondary/20 shadow-sm">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center">
                  <Heart className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Seu programa</p>
                  <p className="text-lg font-serif font-semibold text-foreground">{programLabels[patient.program] || patient.program}</p>
                  {patient.program_start_date && (
                    <p className="text-xs text-muted-foreground">
                      Desde {format(new Date(patient.program_start_date), "dd/MM/yyyy")}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Amélia highlight card */}
        {anamnesisCompleted && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Link to="/paciente/amelia">
              <Card className="group bg-gradient-to-r from-primary/5 via-card to-primary/5 border-primary/15 shadow-sm hover:shadow-md hover:border-primary/30 transition-all cursor-pointer overflow-hidden">
                <CardContent className="p-6 flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/15 transition-colors">
                    <Bot className="w-7 h-7 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-serif font-semibold text-lg text-foreground">Falar com a Amélia</p>
                      <Sparkles className="w-4 h-4 text-primary/60" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Precisa de orientação? A Amélia está aqui para acolher e ajudar.
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        )}

        {/* Quick Actions grid */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-3">Atalhos rápidos</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickActions.filter(a => a.to !== "/paciente/amelia").map((item) => {
              const disabled = item.gated && !anamnesisCompleted;
              const content = (
                <Card className={cn(
                  "transition-all h-full",
                  disabled
                    ? "opacity-40 cursor-not-allowed"
                    : "hover:shadow-md hover:border-primary/30 cursor-pointer group"
                )}>
                  <CardContent className="flex flex-col items-center text-center gap-3 p-5">
                    <div className={cn(
                      "w-11 h-11 rounded-xl flex items-center justify-center transition-colors",
                      disabled ? "bg-muted" : "bg-primary/8 group-hover:bg-primary/15"
                    )}>
                      {disabled ? (
                        <Lock className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <item.icon className="w-5 h-5 text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{item.sub}</p>
                    </div>
                  </CardContent>
                </Card>
              );

              return disabled ? (
                <div key={item.to}>{content}</div>
              ) : (
                <Link key={item.to} to={item.to}>{content}</Link>
              );
            })}
          </div>
        </motion.div>

        {/* Content sections - only show when anamnese completed */}
        {anamnesisCompleted && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-serif flex items-center gap-2">
                  <CalendarPlus className="w-4 h-4 text-primary" />
                  Próximas Consultas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {appointments.length === 0 ? (
                  <div className="text-center py-6">
                    <CalendarPlus className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Nenhuma consulta agendada.</p>
                    <Link to="/paciente/agendamento" className="text-xs text-primary hover:underline mt-1 inline-block">
                      Agendar agora →
                    </Link>
                  </div>
                ) : (
                  appointments.map((a) => (
                    <div key={a.id} className="flex items-center justify-between p-3 rounded-xl bg-accent/40 border border-border/50">
                      <div>
                        <p className="text-sm font-medium text-foreground">{typeLabels[a.appointment_type] || a.appointment_type}</p>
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

            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-serif flex items-center gap-2">
                  <FileText className="w-4 h-4 text-secondary" />
                  Exames Recentes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {exams.length === 0 ? (
                  <div className="text-center py-6">
                    <FileText className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Nenhum exame enviado.</p>
                    <Link to="/paciente/exames" className="text-xs text-primary hover:underline mt-1 inline-block">
                      Enviar exame →
                    </Link>
                  </div>
                ) : (
                  exams.map((e) => (
                    <div key={e.id} className="flex items-center justify-between p-3 rounded-xl bg-accent/40 border border-border/50">
                      <div>
                        <p className="text-sm font-medium text-foreground">{e.exam_name}</p>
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
          </motion.div>
        )}
      </div>
    </div>
  );
}
