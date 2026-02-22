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
      <h1 className="text-3xl font-serif font-bold">Dashboard</h1>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((m) => (
          <Card key={m.label} className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{m.label}</CardTitle>
              <m.icon className={`h-5 w-5 ${m.color}`} />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-serif font-bold">{m.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Records */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-serif">Últimas Fichas</CardTitle>
          </CardHeader>
          <CardContent>
            {recentRecords.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum registro encontrado.</p>
            ) : (
              <div className="space-y-3">
                {recentRecords.map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium">{r.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {(r.patients as any)?.full_name} · {recordTypeLabels[r.record_type] || r.record_type}
                      </p>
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
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-serif">Próximas Consultas</CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma consulta agendada.</p>
            ) : (
              <div className="space-y-3">
                {upcomingAppointments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium">{(a.patients as any)?.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {appointmentTypeLabels[a.appointment_type] || a.appointment_type}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">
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
