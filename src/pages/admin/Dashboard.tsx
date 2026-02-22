import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Users, UserCheck, FileText, CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Metrics {
  totalPatients: number;
  inProgram: number;
  pendingExams: number;
  monthAppointments: number;
}

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState<Metrics>({ totalPatients: 0, inProgram: 0, pendingExams: 0, monthAppointments: 0 });
  const [recentRecords, setRecentRecords] = useState<any[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split("T")[0];
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split("T")[0];

    const [patientsRes, programRes, examsRes, appointmentsRes, recordsRes, upcomingRes] = await Promise.all([
      supabase.from("patients").select("id", { count: "exact", head: true }),
      supabase.from("patients").select("id", { count: "exact", head: true }).not("program", "is", null).neq("program", "avulso"),
      supabase.from("exams").select("id", { count: "exact", head: true }).eq("status", "pendente"),
      supabase.from("appointments").select("id", { count: "exact", head: true }).gte("scheduled_date", startOfMonth).lte("scheduled_date", endOfMonth),
      supabase.from("clinical_records").select("*, patients(full_name)").order("created_at", { ascending: false }).limit(5),
      supabase.from("appointments").select("*, patients(full_name)").gte("scheduled_date", today.toISOString().split("T")[0]).order("scheduled_date", { ascending: true }).order("scheduled_time", { ascending: true }).limit(4),
    ]);

    setMetrics({
      totalPatients: patientsRes.count ?? 0,
      inProgram: programRes.count ?? 0,
      pendingExams: examsRes.count ?? 0,
      monthAppointments: appointmentsRes.count ?? 0,
    });
    setRecentRecords(recordsRes.data ?? []);
    setUpcomingAppointments(upcomingRes.data ?? []);
    setLoading(false);
  };

  const metricCards = [
    { label: "Total Pacientes", value: metrics.totalPatients, icon: Users, color: "text-primary" },
    { label: "Em Programa", value: metrics.inProgram, icon: UserCheck, color: "text-secondary" },
    { label: "Exames Pendentes", value: metrics.pendingExams, icon: FileText, color: "text-destructive" },
    { label: "Consultas do Mês", value: metrics.monthAppointments, icon: CalendarDays, color: "text-primary" },
  ];

  const recordTypeLabels: Record<string, string> = {
    consulta: "Consulta", exame: "Exame", conduta: "Conduta",
    arteterapia: "Arteterapia", observacao: "Observação",
  };

  const appointmentTypeLabels: Record<string, string> = {
    avulsa: "Avulsa", programa: "Programa", familiar: "Familiar",
    arteterapia: "Arteterapia", retorno: "Retorno", telemedicina: "Telemedicina",
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Bem-vinda de volta, Dra. Mayra</p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((m) => (
          <Card key={m.label} className="border border-border bg-card shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10`}>
                  <m.icon className={`h-5 w-5 text-primary`} />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{m.label}</p>
              <p className="text-2xl font-serif font-bold text-foreground mt-1">{m.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Records */}
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-serif">Últimas Fichas</CardTitle>
              <span className="text-xs text-primary cursor-pointer hover:underline">Ver todas</span>
            </div>
          </CardHeader>
          <CardContent>
            {recentRecords.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum registro encontrado.</p>
            ) : (
              <div className="space-y-1">
                {recentRecords.map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-3 px-2 rounded-md hover:bg-accent/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary/10">
                        <FileText className="h-4 w-4 text-secondary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{r.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {(r.patients as any)?.full_name} · {recordTypeLabels[r.record_type] || r.record_type}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(r.created_at), "dd/MM", { locale: ptBR })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Appointments */}
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-serif">Próximas Consultas</CardTitle>
              <span className="text-xs text-primary cursor-pointer hover:underline">Ver todas</span>
            </div>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma consulta agendada.</p>
            ) : (
              <div className="space-y-1">
                {upcomingAppointments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-3 px-2 rounded-md hover:bg-accent/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                        <CalendarDays className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{(a.patients as any)?.full_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {appointmentTypeLabels[a.appointment_type] || a.appointment_type}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-foreground">
                        {format(new Date(a.scheduled_date), "dd/MM", { locale: ptBR })}
                      </p>
                      <p className="text-xs text-muted-foreground">{a.scheduled_time?.slice(0, 5)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
