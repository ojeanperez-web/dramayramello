import { Card, CardContent } from "@/components/ui/card";
import { ClipboardList } from "lucide-react";

interface Props {
  data: {
    responses: any;
    ai_summary: string | null;
    ai_attention_points: any;
    ai_suggested_exams: any;
  };
}

const sectionLabels: Record<string, string> = {
  dados_pessoais: "Dados Pessoais",
  queixa_principal: "Queixa Principal",
  antecedentes_pessoais: "Antecedentes Pessoais",
  antecedentes_familiares: "Antecedentes Familiares",
  habitos_vida: "Hábitos de Vida",
  saude_genero: "Saúde Específica",
  saude_mental: "Saúde Mental",
  revisao_sistemas: "Revisão de Sistemas",
};

const fieldLabels: Record<string, string> = {
  data_nascimento: "Data de Nascimento",
  genero: "Gênero",
  estado_civil: "Estado Civil",
  profissao: "Profissão",
  endereco: "Endereço",
  telefone: "Telefone",
  cpf: "CPF",
  queixa: "Queixa Principal",
  duracao: "Duração",
  tratamento_previo: "Tratamento Prévio",
  doencas_cronicas: "Doenças Crônicas",
  cirurgias: "Cirurgias",
  internacoes: "Internações",
  medicamentos: "Medicamentos",
  alergias: "Alergias",
  historico: "Histórico Familiar",
  tabagismo: "Tabagismo",
  etilismo: "Etilismo",
  atividade_fisica: "Atividade Física",
  alimentacao: "Alimentação",
  sono: "Sono",
  substancias: "Substâncias",
  avaliacao_mental: "Avaliação Mental",
  tristeza: "Tristeza/Desânimo",
  perda_interesse: "Perda de Interesse",
  rede_apoio: "Rede de Apoio",
  moradia_renda: "Moradia e Renda",
};

function formatValue(val: any): string {
  if (val === null || val === undefined || val === "") return "—";
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "—";
  if (typeof val === "boolean") return val ? "Sim" : "Não";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export default function AnamneseReadOnly({ data }: Props) {
  const responses = typeof data.responses === "object" ? data.responses : {};

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <ClipboardList className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-serif font-bold">Sua Anamnese</h1>
          <p className="text-sm text-muted-foreground">Respostas enviadas (somente leitura)</p>
        </div>
      </div>

      {/* Responses breakdown */}
      {Object.entries(sectionLabels).map(([key, label]) => {
        const section = (responses as any)[key];
        if (!section || typeof section !== "object") return null;
        const entries = Object.entries(section).filter(([, v]) => v !== null && v !== undefined && v !== "");
        if (entries.length === 0) return null;

        return (
          <Card key={key} className="bg-card border-border">
            <CardContent className="p-6 space-y-3">
              <h2 className="font-serif font-semibold text-lg">{label}</h2>
              <div className="grid gap-2">
                {entries.map(([field, value]) => (
                  <div key={field} className="flex flex-col sm:flex-row sm:items-baseline gap-1">
                    <span className="text-xs font-medium text-muted-foreground min-w-[160px]">
                      {fieldLabels[field] || field}:
                    </span>
                    <span className="text-sm">{formatValue(value)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
