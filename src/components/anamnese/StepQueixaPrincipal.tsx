import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  data: any;
  onChange: (data: any) => void;
}

export default function StepQueixaPrincipal({ data, onChange }: Props) {
  const update = (field: string, value: string) => onChange({ ...data, [field]: value });

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-serif font-semibold">Queixa Principal</h2>
      <p className="text-sm text-muted-foreground">Conte-nos o que te trouxe até aqui.</p>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Qual o principal motivo que te trouxe aqui?</Label>
          <Textarea value={data.queixa_principal || ""} onChange={(e) => update("queixa_principal", e.target.value)} placeholder="Descreva com suas palavras o que está sentindo ou o que te motivou a buscar atendimento..." rows={4} />
        </div>
        <div className="space-y-2">
          <Label>Há quanto tempo sente isso?</Label>
          <Input value={data.tempo_queixa || ""} onChange={(e) => update("tempo_queixa", e.target.value)} placeholder="Ex: 3 meses, 2 anos, desde a infância..." />
        </div>
        <div className="space-y-2">
          <Label>Já fez algum tratamento para isso?</Label>
          <Select value={data.tratamento_anterior || ""} onValueChange={(v) => update("tratamento_anterior", v)}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="sim">Sim</SelectItem>
              <SelectItem value="nao">Não</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {data.tratamento_anterior === "sim" && (
          <div className="space-y-2">
            <Label>Descreva o tratamento realizado</Label>
            <Textarea value={data.descricao_tratamento || ""} onChange={(e) => update("descricao_tratamento", e.target.value)} placeholder="Medicamentos usados, procedimentos, acompanhamento..." rows={3} />
          </div>
        )}
      </div>
    </div>
  );
}
