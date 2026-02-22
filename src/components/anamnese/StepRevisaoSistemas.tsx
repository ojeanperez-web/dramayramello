import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

interface Props {
  data: any;
  onChange: (data: any) => void;
}

const sistemas: Record<string, string[]> = {
  "Cardiovascular": ["Dor no peito", "Palpitações", "Falta de ar ao esforço", "Inchaço nas pernas"],
  "Respiratório": ["Tosse crônica", "Chiado no peito", "Falta de ar em repouso", "Ronco"],
  "Gastrointestinal": ["Azia/Refluxo", "Dor abdominal frequente", "Constipação", "Diarreia", "Náusea"],
  "Musculoesquelético": ["Dor lombar", "Dor articular", "Rigidez matinal", "Fraqueza muscular"],
  "Neurológico": ["Dor de cabeça frequente", "Tontura", "Formigamento", "Perda de memória"],
  "Endócrino": ["Sede excessiva", "Ganho/perda de peso inexplicável", "Intolerância ao frio/calor"],
  "Pele": ["Manchas novas", "Coceira crônica", "Lesões que não cicatrizam", "Queda de cabelo"],
  "Geniturinário": ["Dor ao urinar", "Incontinência", "Sangue na urina"],
};

export default function StepRevisaoSistemas({ data, onChange }: Props) {
  const selected: string[] = data.sintomas_sistemas || [];

  const toggle = (s: string) => {
    const next = selected.includes(s) ? selected.filter((x) => x !== s) : [...selected, s];
    onChange({ ...data, sintomas_sistemas: next });
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-serif font-semibold">Revisão de Sistemas</h2>
      <p className="text-sm text-muted-foreground">Marque os sintomas que você tem sentido nos últimos meses.</p>

      {Object.entries(sistemas).map(([sistema, sintomas]) => (
        <div key={sistema}>
          <Label className="text-sm font-semibold text-primary">{sistema}</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-1">
            {sintomas.map((s) => (
              <label key={s} className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-accent/50 transition-colors">
                <Checkbox checked={selected.includes(s)} onCheckedChange={() => toggle(s)} />
                {s}
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
