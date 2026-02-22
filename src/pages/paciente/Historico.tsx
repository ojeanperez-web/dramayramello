import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stethoscope, FlaskConical, ClipboardList, Palette, Eye } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface ClinicalRecord {
  id: string;
  record_type: string;
  title: string;
  content: string | null;
  created_at: string;
}

interface Appointment {
  id: string;
  appointment_type: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
  notes: string | null;
}

type TimelineItem = {
  id: string;
  type: "record" | "appointment";
  date: string;
  title: string;
  subtitle: string;
  content: string | null;
  category: string;
};

const recordIcons: Record<string, any> = {
  consulta: Stethoscope,
  exame: FlaskConical,
  conduta: ClipboardList,
  arteterapia: Palette,
  observacao: Eye,
};

const recordColors: Record<string, string> = {
  consulta: "bg-primary/10 text-primary border-primary/30",
  exame: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  conduta: "bg-green-500/10 text-green-400 border-green-500/30",
  arteterapia: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  observacao: "bg-muted text-muted-foreground border-border",
  appointment: "bg-secondary/10 text-secondary border-secondary/30",
};

const typeLabels: Record<string, string> = {
  consulta: "Consulta",
  exame: "Exame",
  conduta: "Conduta",
  arteterapia: "Arteterapia",
  observacao: "Observação",
  avulsa: "Consulta Avulsa",
  programa: "Programa",
  familiar: "Familiar",
  retorno: "Retorno",
  telemedicina: "Telemedicina",
};

export default function Historico() {
  const { user } = useAuth();
  const [items, setItems] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("todos");

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data: patient } = await supabase
        .from("patients")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!patient) { setLoading(false); return; }

      const [recordsRes, apptsRes] = await Promise.all([
        supabase
          .from("clinical_records")
          .select("*")
          .eq("patient_id", patient.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("appointments")
          .select("*")
          .eq("patient_id", patient.id)
          .in("status", ["realizada", "confirmada", "agendada"])
          .order("scheduled_date", { ascending: false }),
      ]);

      const recordItems: TimelineItem[] = (recordsRes.data || []).map((r: ClinicalRecord) => ({
        id: r.id,
        type: "record",
        date: r.created_at,
        title: r.title,
        subtitle: typeLabels[r.record_type] || r.record_type,
        content: r.content,
        category: r.record_type,
      }));

      const apptItems: TimelineItem[] = (apptsRes.data || []).map((a: Appointment) => ({
        id: a.id,
        type: "appointment",
        date: a.scheduled_date + "T" + a.scheduled_time,
        title: typeLabels[a.appointment_type] || a.appointment_type,
        subtitle: `${a.status} — ${a.scheduled_time.slice(0, 5)}`,
        content: a.notes,
        category: "appointment",
      }));

      const all = [...recordItems, ...apptItems].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      setItems(all);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const filtered = filter === "todos" ? items : items.filter((i) => i.category === filter);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold">Histórico Clínico</h1>
        <p className="text-muted-foreground mt-1">Todas as suas consultas e registros.</p>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {["todos", "consulta", "exame", "conduta", "arteterapia", "observacao", "appointment"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs border transition-colors",
              filter === f ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"
            )}
          >
            {f === "todos" ? "Todos" : f === "appointment" ? "Consultas agendadas" : typeLabels[f] || f}
          </button>
        ))}
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-12">Nenhum registro encontrado.</p>
      ) : (
        <div className="relative space-y-4">
          <div className="absolute left-5 top-0 bottom-0 w-px bg-border" />
          {filtered.map((item) => {
            const Icon = recordIcons[item.category] || Stethoscope;
            const colorClass = recordColors[item.category] || recordColors.observacao;
            return (
              <div key={item.id} className="relative pl-12">
                <div className={cn("absolute left-3 top-4 w-5 h-5 rounded-full flex items-center justify-center border", colorClass)}>
                  <Icon className="w-3 h-3" />
                </div>
                <Card>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{item.title}</p>
                      <Badge variant="outline" className="text-xs">{item.subtitle}</Badge>
                    </div>
                    {item.content && (
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{item.content}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(item.date), "dd/MM/yyyy 'às' HH:mm")}
                    </p>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
