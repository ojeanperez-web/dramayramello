import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Plus, Stethoscope, AlertTriangle, TestTube } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ClinicalRecordModal } from "@/components/admin/ClinicalRecordModal";

const programLabels: Record<string, string> = {
  essencial: "Essencial", completo: "Completo", premium: "Premium",
  familia: "Família", avulso: "Avulso",
};

const programConsultas: Record<string, number> = {
  essencial: 3, completo: 4, premium: 5,
};

const recordTypeColors: Record<string, string> = {
  consulta: "bg-primary/20 text-primary",
  exame: "bg-secondary/20 text-secondary",
  conduta: "bg-accent text-accent-foreground",
  arteterapia: "bg-primary/10 text-primary",
  observacao: "bg-muted text-muted-foreground",
};

const recordTypeLabels: Record<string, string> = {
  consulta: "Consulta", exame: "Exame", conduta: "Conduta",
  arteterapia: "Arteterapia", observacao: "Observação",
};

export default function PacienteDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [patient, setPatient] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [consultaCount, setConsultaCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [anamnesis, setAnamnesis] = useState<any>(null);

  useEffect(() => { if (id) fetchPatient(); }, [id]);

  const fetchPatient = async () => {
    const [patientRes, recordsRes, consultaRes, anamnesisRes] = await Promise.all([
      supabase.from("patients").select("*").eq("id", id!).single(),
      supabase.from("clinical_records").select("*").eq("patient_id", id!).order("created_at", { ascending: false }),
      supabase.from("clinical_records").select("id", { count: "exact", head: true }).eq("patient_id", id!).eq("record_type", "consulta"),
      supabase.from("anamnesis").select("*").eq("patient_id", id!).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    setPatient(patientRes.data);
    setRecords(recordsRes.data ?? []);
    setConsultaCount(consultaRes.count ?? 0);
    setAnamnesis(anamnesisRes.data);
    setLoading(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  if (!patient) return <p className="text-muted-foreground">Paciente não encontrado.</p>;

  const totalConsultas = patient.program ? (programConsultas[patient.program] || 0) : 0;
  const progress = totalConsultas > 0 ? Math.min((consultaCount / totalConsultas) * 100, 100) : 0;
  const initials = patient.full_name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/admin/pacientes")}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center text-primary font-serif text-xl font-bold">
            {initials}
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold">{patient.full_name}</h1>
            <div className="flex items-center gap-2 mt-1">
              {patient.program && <Badge variant="secondary" className="rounded-full text-xs">{programLabels[patient.program]}</Badge>}
              {patient.allergies?.map((a: string) => (
                <Badge key={a} variant="destructive" className="rounded-full text-xs">{a}</Badge>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Personal data */}
        <div className="space-y-4">
          <Card className="bg-card border-border">
            <CardHeader><CardTitle className="text-base font-serif">Dados Pessoais</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {[
                ["CPF", patient.cpf],
                ["Telefone", patient.phone],
                ["E-mail", patient.email],
                ["Nascimento", patient.date_of_birth ? format(new Date(patient.date_of_birth), "dd/MM/yyyy") : null],
                ["Gênero", patient.gender],
                ["Endereço", patient.address],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <p className="text-muted-foreground text-xs">{label}</p>
                  <p className="font-medium">{(value as string) || "—"}</p>
                </div>
              ))}
              {patient.comorbidities?.length > 0 && (
                <div>
                  <p className="text-muted-foreground text-xs">Comorbidades</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {patient.comorbidities.map((c: string) => (
                      <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {patient.observations && (
                <div>
                  <p className="text-muted-foreground text-xs">Observações</p>
                  <p>{patient.observations}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Program progress */}
          {patient.program && patient.program !== "avulso" && (
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-base font-serif">Programa {programLabels[patient.program]}</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-2">
                  {consultaCount} de {totalConsultas} consultas realizadas
                </p>
                <Progress value={progress} className="h-2" />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Tabs */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="timeline">
            <TabsList className="mb-4">
              <TabsTrigger value="timeline">Timeline Clínica</TabsTrigger>
              <TabsTrigger value="anamnese">Anamnese</TabsTrigger>
            </TabsList>

            <TabsContent value="timeline">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-serif font-semibold">Timeline Clínica</h2>
                <Button size="sm" onClick={() => setModalOpen(true)} className="gap-2">
                  <Plus className="w-4 h-4" /> Novo Registro
                </Button>
              </div>

              {records.length === 0 ? (
                <Card className="bg-card border-border">
                  <CardContent className="py-8 text-center text-muted-foreground">
                    Nenhum registro clínico encontrado.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {records.map((r) => (
                    <Card key={r.id} className="bg-card border-border">
                      <CardContent className="py-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${recordTypeColors[r.record_type] || ""}`}>
                              {recordTypeLabels[r.record_type] || r.record_type}
                            </span>
                            <h3 className="font-medium text-sm">{r.title}</h3>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(r.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                          </span>
                        </div>
                        {r.content && <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap">{r.content}</p>}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="anamnese">
              {!anamnesis ? (
                <Card className="bg-card border-border">
                  <CardContent className="py-8 text-center text-muted-foreground">
                    Paciente ainda não preencheu a anamnese.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {/* AI Summary */}
                  {anamnesis.ai_summary && (
                    <Card className="bg-card border-border">
                      <CardContent className="p-6 space-y-3">
                        <div className="flex items-center gap-2">
                          <Stethoscope className="w-5 h-5 text-primary" />
                          <h3 className="font-serif font-semibold">Resumo Clínico (IA)</h3>
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{anamnesis.ai_summary}</p>
                      </CardContent>
                    </Card>
                  )}

                  {/* Attention Points */}
                  {anamnesis.ai_attention_points?.length > 0 && (
                    <Card className="bg-card border-border">
                      <CardContent className="p-6 space-y-3">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5 text-primary" />
                          <h3 className="font-serif font-semibold">Pontos de Atenção</h3>
                        </div>
                        <div className="space-y-2">
                          {anamnesis.ai_attention_points.map((p: any, i: number) => (
                            <div key={i} className="flex items-start gap-2">
                              <Badge variant="outline" className={`text-xs shrink-0 mt-0.5 ${
                                p.level === "alto" ? "border-destructive text-destructive" :
                                p.level === "medio" ? "border-primary text-primary" :
                                "border-secondary text-secondary"
                              }`}>{p.level}</Badge>
                              <p className="text-sm">{p.text}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Suggested Exams */}
                  {anamnesis.ai_suggested_exams?.length > 0 && (
                    <Card className="bg-card border-border">
                      <CardContent className="p-6 space-y-3">
                        <div className="flex items-center gap-2">
                          <TestTube className="w-5 h-5 text-secondary" />
                          <h3 className="font-serif font-semibold">Sugestões de Exames</h3>
                        </div>
                        <div className="space-y-2">
                          {anamnesis.ai_suggested_exams.map((e: any, i: number) => (
                            <div key={i} className="p-3 rounded-lg bg-accent/50">
                              <p className="text-sm font-medium">{e.name}</p>
                              <p className="text-xs text-muted-foreground">{e.reason}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Full Responses */}
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <CardTitle className="text-base font-serif">Respostas Completas</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <AnamnesisResponses responses={anamnesis.responses} />
                    </CardContent>
                  </Card>

                  <p className="text-xs text-muted-foreground">
                    Preenchida em {format(new Date(anamnesis.completed_at || anamnesis.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <ClinicalRecordModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        patientId={id!}
        userId={user?.id}
        onSaved={fetchPatient}
      />
    </div>
  );
}

const sectionLabels: Record<string, string> = {
  dados_pessoais: "Dados Pessoais",
  queixa_principal: "Queixa Principal",
  antecedentes_pessoais: "Antecedentes Pessoais",
  antecedentes_familiares: "Antecedentes Familiares",
  habitos_vida: "Hábitos de Vida",
  saude_genero: "Saúde Específica",
  saude_mental: "Saúde Mental e Social",
  revisao_sistemas: "Revisão de Sistemas",
};

function AnamnesisResponses({ responses }: { responses: any }) {
  if (!responses) return null;
  return (
    <div className="space-y-4">
      {Object.entries(responses).map(([section, data]) => (
        <div key={section}>
          <p className="text-sm font-semibold text-primary mb-1">{sectionLabels[section] || section}</p>
          <div className="space-y-1 text-sm">
            {Object.entries(data as Record<string, any>).map(([key, value]) => {
              if (!value || (Array.isArray(value) && value.length === 0)) return null;
              const display = Array.isArray(value) ? value.join(", ") : typeof value === "object" ? JSON.stringify(value) : String(value);
              return (
                <div key={key} className="flex gap-2">
                  <span className="text-muted-foreground min-w-[140px]">{key.replace(/_/g, " ")}:</span>
                  <span>{display}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
