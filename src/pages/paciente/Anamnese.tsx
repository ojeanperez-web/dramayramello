import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Loader2, AlertTriangle, Stethoscope, TestTube } from "lucide-react";
import StepDadosPessoais from "@/components/anamnese/StepDadosPessoais";
import StepQueixaPrincipal from "@/components/anamnese/StepQueixaPrincipal";
import StepAntecedentesPessoais from "@/components/anamnese/StepAntecedentesPessoais";
import StepAntecedentesFamiliares from "@/components/anamnese/StepAntecedentesFamiliares";
import StepHabitosVida from "@/components/anamnese/StepHabitosVida";
import StepSaudeGenero from "@/components/anamnese/StepSaudeGenero";
import StepSaudeMental from "@/components/anamnese/StepSaudeMental";
import StepRevisaoSistemas from "@/components/anamnese/StepRevisaoSistemas";
import { Badge } from "@/components/ui/badge";
import AnamneseReadOnly from "@/components/anamnese/AnamneseReadOnly";

const stepTitles = [
  "Dados Pessoais", "Queixa Principal", "Antecedentes Pessoais",
  "Antecedentes Familiares", "Hábitos de Vida", "Saúde Específica",
  "Saúde Mental", "Revisão de Sistemas",
];

interface AIResult {
  summary: string;
  attention_points: { level: string; text: string }[];
  suggested_exams: { name: string; reason: string }[];
}

export default function Anamnese() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [aiResult, setAiResult] = useState<AIResult | null>(null);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [readOnly, setReadOnly] = useState<null | { responses: any; ai_summary: string | null; ai_attention_points: any; ai_suggested_exams: any }>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);

  const [formData, setFormData] = useState({
    dados_pessoais: {} as any,
    queixa_principal: {} as any,
    antecedentes_pessoais: {} as any,
    antecedentes_familiares: {} as any,
    habitos_vida: {} as any,
    saude_genero: {} as any,
    saude_mental: {} as any,
    revisao_sistemas: {} as any,
  });

  // Check if anamnese already completed → show read-only
  useEffect(() => {
    if (!user) return;
    const check = async () => {
      const { data: patient } = await supabase
        .from("patients")
        .select("id, anamnesis_completed")
        .eq("user_id", user.id)
        .maybeSingle();

      if (patient?.anamnesis_completed) {
        const { data: anamnesis } = await supabase
          .from("anamnesis")
          .select("responses, ai_summary, ai_attention_points, ai_suggested_exams")
          .eq("patient_id", patient.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (anamnesis) {
          setReadOnly(anamnesis);
        }
      }
      setCheckingStatus(false);
    };
    check();
  }, [user]);

  const totalSteps = stepTitles.length;
  const progress = ((step + 1) / totalSteps) * 100;

  const updateSection = (section: string) => (data: any) => {
    setFormData((prev) => ({ ...prev, [section]: data }));
  };

  const renderStep = () => {
    switch (step) {
      case 0: return <StepDadosPessoais data={formData.dados_pessoais} onChange={updateSection("dados_pessoais")} />;
      case 1: return <StepQueixaPrincipal data={formData.queixa_principal} onChange={updateSection("queixa_principal")} />;
      case 2: return <StepAntecedentesPessoais data={formData.antecedentes_pessoais} onChange={updateSection("antecedentes_pessoais")} />;
      case 3: return <StepAntecedentesFamiliares data={formData.antecedentes_familiares} onChange={updateSection("antecedentes_familiares")} />;
      case 4: return <StepHabitosVida data={formData.habitos_vida} onChange={updateSection("habitos_vida")} />;
      case 5: return <StepSaudeGenero data={formData.saude_genero} onChange={updateSection("saude_genero")} genero={formData.dados_pessoais.genero || ""} />;
      case 6: return <StepSaudeMental data={formData.saude_mental} onChange={updateSection("saude_mental")} />;
      case 7: return <StepRevisaoSistemas data={formData.revisao_sistemas} onChange={updateSection("revisao_sistemas")} />;
      default: return null;
    }
  };

  const handleFinish = async () => {
    if (!user) return;
    setSaving(true);

    try {
      const { data: patient } = await supabase
        .from("patients")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!patient) {
        toast({ title: "Erro", description: "Paciente não encontrado.", variant: "destructive" });
        setSaving(false);
        return;
      }

      setPatientId(patient.id);

      const { error: insertError } = await supabase.from("anamnesis").insert({
        patient_id: patient.id,
        responses: formData,
      });

      if (insertError) throw insertError;

      await supabase.from("patients").update({ anamnesis_completed: true }).eq("id", patient.id);

      const dp = formData.dados_pessoais;
      const patientUpdate: any = {};
      if (dp.data_nascimento) patientUpdate.date_of_birth = dp.data_nascimento;
      if (dp.genero) patientUpdate.gender = dp.genero;
      if (dp.endereco) patientUpdate.address = dp.endereco;
      if (dp.telefone) patientUpdate.phone = dp.telefone;
      if (dp.cpf) patientUpdate.cpf = dp.cpf;
      if (formData.antecedentes_pessoais.alergias) {
        patientUpdate.allergies = formData.antecedentes_pessoais.alergias.split(",").map((a: string) => a.trim()).filter(Boolean);
      }
      if (formData.antecedentes_pessoais.doencas_cronicas?.length) {
        patientUpdate.comorbidities = formData.antecedentes_pessoais.doencas_cronicas;
      }
      if (Object.keys(patientUpdate).length > 0) {
        await supabase.from("patients").update(patientUpdate).eq("id", patient.id);
      }

      setSaving(false);
      setShowSummary(true);

      setAnalyzing(true);
      try {
        const { data: fnData, error: fnError } = await supabase.functions.invoke("analyze-anamnesis", {
          body: { responses: formData, patient_id: patient.id },
        });

        if (fnError) throw fnError;

        if (fnData?.summary) {
          setAiResult(fnData);
          await supabase.from("anamnesis")
            .update({
              ai_summary: fnData.summary,
              ai_attention_points: fnData.attention_points,
              ai_suggested_exams: fnData.suggested_exams,
            })
            .eq("patient_id", patient.id);
        }
      } catch (aiErr) {
        console.error("AI analysis error:", aiErr);
      }
      setAnalyzing(false);

    } catch (err: any) {
      console.error(err);
      toast({ title: "Erro ao salvar", description: err.message, variant: "destructive" });
      setSaving(false);
    }
  };

  if (checkingStatus) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Read-only mode
  if (readOnly) {
    return <AnamneseReadOnly data={readOnly} />;
  }

  if (showSummary) {
    return (
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full bg-secondary/20 flex items-center justify-center mx-auto">
            <Check className="w-8 h-8 text-secondary" />
          </div>
          <h1 className="text-2xl font-serif font-bold">Anamnese Concluída!</h1>
          <p className="text-muted-foreground">Suas informações foram registradas com sucesso.</p>
        </div>

        {analyzing && (
          <Card className="bg-card border-border">
            <CardContent className="p-6 flex items-center gap-4">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <div>
                <p className="font-medium">Analisando suas informações...</p>
                <p className="text-sm text-muted-foreground">Nossa IA está gerando um resumo clínico para a Dra. Mayra.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {aiResult && (
          <div className="space-y-4">
            <Card className="bg-card border-border">
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-primary" />
                  <h2 className="font-serif font-semibold text-lg">Resumo Clínico</h2>
                </div>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{aiResult.summary}</p>
              </CardContent>
            </Card>

            {aiResult.attention_points?.length > 0 && (
              <Card className="bg-card border-border">
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-primary" />
                    <h2 className="font-serif font-semibold text-lg">Pontos de Atenção</h2>
                  </div>
                  <div className="space-y-2">
                    {aiResult.attention_points.map((p, i) => (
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

            {aiResult.suggested_exams?.length > 0 && (
              <Card className="bg-card border-border">
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <TestTube className="w-5 h-5 text-secondary" />
                    <h2 className="font-serif font-semibold text-lg">Sugestões de Exames Iniciais</h2>
                  </div>
                  <div className="space-y-2">
                    {aiResult.suggested_exams.map((e, i) => (
                      <div key={i} className="p-3 rounded-lg bg-accent/50">
                        <p className="text-sm font-medium">{e.name}</p>
                        <p className="text-xs text-muted-foreground">{e.reason}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        <div className="text-center">
          <Button onClick={() => navigate("/paciente/dashboard")} className="gap-2">
            Ir para o Dashboard
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-bold">Questionário de Anamnese</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Etapa {step + 1} de {totalSteps}: {stepTitles[step]}
        </p>
      </div>

      <Progress value={progress} className="h-2" />

      <Card className="bg-card border-border">
        <CardContent className="p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setStep((s) => s - 1)} disabled={step === 0} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Anterior
        </Button>

        {step < totalSteps - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)} className="gap-2">
            Próximo <ArrowRight className="w-4 h-4" />
          </Button>
        ) : (
          <Button onClick={handleFinish} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {saving ? "Salvando..." : "Finalizar"}
          </Button>
        )}
      </div>
    </div>
  );
}
