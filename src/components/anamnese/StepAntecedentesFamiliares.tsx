import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

interface Props {
  data: any;
  onChange: (data: any) => void;
}

const doencasFamiliares = [
  "Diabetes", "Hipertensão", "Câncer", "Doenças cardíacas", "AVC",
  "Depressão/Ansiedade", "Alzheimer/Demência", "Obesidade",
  "Doença renal", "Asma/Bronquite", "Colesterol alto", "Tireoide",
];

export default function StepAntecedentesFamiliares({ data, onChange }: Props) {
  const historico: Record<string, string> = data.historico_familiar || {};

  const toggleDoenca = (d: string) => {
    const next = { ...historico };
    if (next[d] !== undefined) {
      delete next[d];
    } else {
      next[d] = "";
    }
    onChange({ ...data, historico_familiar: next });
  };

  const setParentesco = (d: string, value: string) => {
    onChange({ ...data, historico_familiar: { ...historico, [d]: value } });
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-serif font-semibold">Antecedentes Familiares</h2>
      <p className="text-sm text-muted-foreground">Histórico de doenças na sua família.</p>

      <div className="space-y-3">
        {doencasFamiliares.map((d) => {
          const checked = historico[d] !== undefined;
          return (
            <div key={d} className="space-y-1">
              <label className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-accent/50 transition-colors">
                <Checkbox checked={checked} onCheckedChange={() => toggleDoenca(d)} />
                {d}
              </label>
              {checked && (
                <Input
                  className="ml-8 w-auto"
                  placeholder="Quem? (pai, mãe, avó...)"
                  value={historico[d]}
                  onChange={(e) => setParentesco(d, e.target.value)}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
