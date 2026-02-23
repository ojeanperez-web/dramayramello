import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { FileText, AlertTriangle, CheckCircle, Clock, Brain, Sparkles } from "lucide-react";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  pendente: { label: "Pendente", color: "bg-muted text-muted-foreground", icon: Clock },
  normal: { label: "Normal", color: "bg-secondary/20 text-secondary", icon: CheckCircle },
  atencao: { label: "Atenção", color: "bg-primary/20 text-primary", icon: AlertTriangle },
  urgente: { label: "Urgente", color: "bg-destructive/20 text-destructive", icon: AlertTriangle },
};

const riskColors: Record<string, string> = {
  alto: "bg-red-500/20 text-red-400 border-red-500/30",
  medio: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  baixo: "bg-green-500/20 text-green-400 border-green-500/30",
};

export default function Exames() {
  const [exams, setExams] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ status: "pendente", patient_summary: "", full_interpretation: "", cids: "" });
  const { toast } = useToast();

  useEffect(() => { fetchExams(); }, []);

  const fetchExams = async () => {
    const { data } = await supabase
      .from("exams")
      .select("*, patients(full_name)")
      .order("created_at", { ascending: false });
    setExams(data ?? []);
    setLoading(false);
  };

  const selectExam = async (exam: any) => {
    setSelected(exam);
    setSignedUrl(null);
    setForm({
      status: exam.status || "pendente",
      patient_summary: exam.patient_summary || "",
      full_interpretation: exam.full_interpretation || "",
      cids: exam.cids?.join(", ") || "",
    });

    // Generate signed URL from storage path
    if (exam.file_url) {
      // Extract path from the stored URL (format: userId/timestamp_filename)
      const match = exam.file_url.match(/\/object\/(?:public|sign)\/exams\/(.+?)(?:\?|$)/);
      const storagePath = match ? decodeURIComponent(match[1]) : null;

      if (storagePath) {
        const { data } = await supabase.storage.from("exams").createSignedUrl(storagePath, 3600);
        if (data?.signedUrl) setSignedUrl(data.signedUrl);
      }
    }
  };

  const prefillFromAI = () => {
    if (!selected?.ai_pre_analysis) return;
    setForm((p) => ({
      ...p,
      full_interpretation: p.full_interpretation || selected.ai_pre_analysis,
    }));
    toast({ title: "Pré-análise da Amélia aplicada nos campos" });
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    const { error } = await supabase.from("exams").update({
      status: form.status,
      patient_summary: form.patient_summary || null,
      full_interpretation: form.full_interpretation || null,
      cids: form.cids ? form.cids.split(",").map((s) => s.trim()) : [],
      analyzed_at: new Date().toISOString(),
    }).eq("id", selected.id);

    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else { toast({ title: "Diagnóstico salvo e liberado" }); fetchExams(); }
    setSaving(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  const aiPoints = selected?.ai_attention_points as any[] | null;
  const aiConduct = selected?.ai_suggested_conduct as any[] | null;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-serif font-bold">Exames</h1>

      <div className="grid lg:grid-cols-[300px_1fr_320px] gap-6">
        {/* Queue */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Fila de Exames</h2>
          {exams.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum exame encontrado.</p>
          ) : (
            exams.map((exam) => {
              const cfg = statusConfig[exam.status] || statusConfig.pendente;
              const hasAI = !!exam.ai_pre_analysis;
              return (
                <Card
                  key={exam.id}
                  className={`bg-card border-border cursor-pointer transition-all hover:border-primary/30 ${selected?.id === exam.id ? "border-primary ring-1 ring-primary/20" : ""}`}
                  onClick={() => selectExam(exam)}
                >
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium truncate">{exam.exam_name}</p>
                      <div className="flex items-center gap-1">
                        {hasAI && <Sparkles className="w-3 h-3 text-primary" />}
                        <Badge className={`rounded-full text-[10px] ${cfg.color}`}>{cfg.label}</Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{(exam.patients as any)?.full_name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{format(new Date(exam.created_at), "dd/MM/yyyy", { locale: ptBR })}</p>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Viewer + AI Pre-analysis */}
        <div className="space-y-4">
          <Card className="bg-card border-border min-h-[200px]">
            <CardContent className="flex items-center justify-center h-full py-8">
              {selected ? (
                <div className="text-center space-y-4">
                  <FileText className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                  <p className="text-sm text-muted-foreground">
                    {signedUrl ? (
                      <a href={signedUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                        Abrir arquivo: {selected.file_name || "documento"}
                      </a>
                    ) : selected.file_url ? (
                      <span className="text-muted-foreground">Carregando arquivo...</span>
                    ) : (
                      "Nenhum arquivo anexado a este exame."
                    )}
                  </p>
                  <div className="text-left max-w-md mx-auto">
                    <p className="text-sm"><span className="text-muted-foreground">Exame:</span> {selected.exam_name}</p>
                    <p className="text-sm"><span className="text-muted-foreground">Paciente:</span> {(selected.patients as any)?.full_name}</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">Selecione um exame para visualizar.</p>
              )}
            </CardContent>
          </Card>

          {/* AI Pre-analysis Section */}
          {selected?.ai_pre_analysis && (
            <Card className="bg-card border-primary/20">
              <CardContent className="py-4 px-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Brain className="w-4 h-4 text-primary" />
                    <h3 className="text-sm font-semibold">Pré-análise Amélia</h3>
                  </div>
                  <Button variant="ghost" size="sm" onClick={prefillFromAI} className="text-xs text-primary">
                    Usar nos campos →
                  </Button>
                </div>

                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selected.ai_pre_analysis}</p>

                {aiPoints && aiPoints.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-2">Pontos de Atenção</p>
                    <div className="space-y-1.5">
                      {aiPoints.map((p: any, i: number) => (
                        <div key={i} className="flex items-start gap-2">
                          <Badge variant="outline" className={`text-[10px] shrink-0 ${riskColors[p.level] || ""}`}>
                            {p.level}
                          </Badge>
                          <p className="text-xs text-foreground/80">{p.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {aiConduct && aiConduct.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-2">Sugestões de Conduta</p>
                    <div className="space-y-1.5">
                      {aiConduct.map((c: any, i: number) => (
                        <div key={i} className="text-xs">
                          <span className="font-medium text-foreground">{c.action}</span>
                          <span className="text-muted-foreground"> — {c.reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Analysis Form */}
        <div className="space-y-4">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Análise</h2>

          {selected ? (
            <>
              <div className="space-y-2">
                <Label>Status Clínico</Label>
                <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="atencao">Atenção</SelectItem>
                    <SelectItem value="urgente">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Resumo para o paciente</Label>
                <Textarea
                  value={form.patient_summary}
                  onChange={(e) => setForm((p) => ({ ...p, patient_summary: e.target.value }))}
                  rows={3}
                  placeholder="Resumo em linguagem acessível..."
                />
              </div>

              <div className="space-y-2">
                <Label>Interpretação completa</Label>
                <Textarea
                  value={form.full_interpretation}
                  onChange={(e) => setForm((p) => ({ ...p, full_interpretation: e.target.value }))}
                  rows={4}
                  placeholder="Análise técnica detalhada..."
                />
              </div>

              <div className="space-y-2">
                <Label>CIDs (separados por vírgula)</Label>
                <Input
                  value={form.cids}
                  onChange={(e) => setForm((p) => ({ ...p, cids: e.target.value }))}
                  placeholder="J06, R05..."
                />
              </div>

              <Button onClick={handleSave} disabled={saving} className="w-full">
                {saving ? "Salvando..." : "Redigir & liberar diagnóstico"}
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Selecione um exame para analisar.</p>
          )}
        </div>
      </div>
    </div>
  );
}
