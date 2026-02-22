import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  data: any;
  onChange: (data: any) => void;
}

const doencasCronicas = [
  "Diabetes", "Hipertensão", "Asma", "Depressão", "Ansiedade",
  "Hipotireoidismo", "Hipertireoidismo", "Artrite/Artrose", "Enxaqueca",
  "Epilepsia", "Doença renal", "Doença cardíaca", "DPOC", "Fibromialgia",
];

export default function StepAntecedentesPessoais({ data, onChange }: Props) {
  const selected: string[] = data.doencas_cronicas || [];

  const toggleDoenca = (d: string) => {
    const next = selected.includes(d) ? selected.filter((x) => x !== d) : [...selected, d];
    onChange({ ...data, doencas_cronicas: next });
  };

  const update = (field: string, value: string) => onChange({ ...data, [field]: value });

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-serif font-semibold">Antecedentes Pessoais</h2>
      <p className="text-sm text-muted-foreground">Seu histórico de saúde pessoal.</p>

      <div className="space-y-2">
        <Label>Doenças crônicas diagnosticadas</Label>
        <div className="grid grid-cols-2 gap-2">
          {doencasCronicas.map((d) => (
            <label key={d} className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-accent/50 transition-colors">
              <Checkbox checked={selected.includes(d)} onCheckedChange={() => toggleDoenca(d)} />
              {d}
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Outras doenças (se houver)</Label>
        <Textarea value={data.outras_doencas || ""} onChange={(e) => update("outras_doencas", e.target.value)} placeholder="Liste outras doenças não mencionadas acima..." rows={2} />
      </div>

      <div className="space-y-2">
        <Label>Cirurgias anteriores</Label>
        <Textarea value={data.cirurgias || ""} onChange={(e) => update("cirurgias", e.target.value)} placeholder="Ex: Apendicectomia em 2015, cesariana em 2018..." rows={2} />
      </div>

      <div className="space-y-2">
        <Label>Internações hospitalares</Label>
        <Textarea value={data.internacoes || ""} onChange={(e) => update("internacoes", e.target.value)} placeholder="Motivo e ano da internação..." rows={2} />
      </div>

      <div className="space-y-2">
        <Label>Medicamentos em uso contínuo</Label>
        <Textarea value={data.medicamentos || ""} onChange={(e) => update("medicamentos", e.target.value)} placeholder="Nome, dose e frequência. Ex: Losartana 50mg 1x/dia..." rows={3} />
      </div>

      <div className="space-y-2">
        <Label>Alergias conhecidas</Label>
        <Textarea value={data.alergias || ""} onChange={(e) => update("alergias", e.target.value)} placeholder="Medicamentos, alimentos, substâncias..." rows={2} />
      </div>
    </div>
  );
}
