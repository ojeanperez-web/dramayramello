import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  data: any;
  onChange: (data: any) => void;
}

export default function StepHabitosVida({ data, onChange }: Props) {
  const update = (field: string, value: string) => onChange({ ...data, [field]: value });

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-serif font-semibold">Hábitos de Vida</h2>
      <p className="text-sm text-muted-foreground">Nos conte um pouco sobre sua rotina.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Tabagismo</Label>
          <Select value={data.tabagismo || ""} onValueChange={(v) => update("tabagismo", v)}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="nunca">Nunca fumei</SelectItem>
              <SelectItem value="ex">Ex-fumante</SelectItem>
              <SelectItem value="atual">Fumo atualmente</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {(data.tabagismo === "ex" || data.tabagismo === "atual") && (
          <div className="space-y-2">
            <Label>Frequência / detalhes</Label>
            <Input value={data.tabagismo_detalhe || ""} onChange={(e) => update("tabagismo_detalhe", e.target.value)} placeholder="Ex: 10 cigarros/dia, parou há 2 anos..." />
          </div>
        )}

        <div className="space-y-2">
          <Label>Consumo de álcool</Label>
          <Select value={data.etilismo || ""} onValueChange={(v) => update("etilismo", v)}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="nunca">Não bebo</SelectItem>
              <SelectItem value="social">Social/Ocasional</SelectItem>
              <SelectItem value="regular">Regular</SelectItem>
              <SelectItem value="diario">Diário</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Atividade física</Label>
          <Select value={data.atividade_fisica || ""} onValueChange={(v) => update("atividade_fisica", v)}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="sedentario">Sedentário</SelectItem>
              <SelectItem value="leve">1-2x por semana</SelectItem>
              <SelectItem value="moderado">3-4x por semana</SelectItem>
              <SelectItem value="intenso">5+ vezes por semana</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {data.atividade_fisica && data.atividade_fisica !== "sedentario" && (
          <div className="space-y-2">
            <Label>Quais atividades?</Label>
            <Input value={data.atividade_detalhe || ""} onChange={(e) => update("atividade_detalhe", e.target.value)} placeholder="Ex: Caminhada, musculação, yoga..." />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label>Como é sua alimentação no dia a dia?</Label>
        <Textarea value={data.alimentacao || ""} onChange={(e) => update("alimentacao", e.target.value)} placeholder="Descreva de forma geral seus hábitos alimentares..." rows={3} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Horas de sono por noite</Label>
          <Select value={data.horas_sono || ""} onValueChange={(v) => update("horas_sono", v)}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="menos5">Menos de 5h</SelectItem>
              <SelectItem value="5a6">5 a 6h</SelectItem>
              <SelectItem value="7a8">7 a 8h</SelectItem>
              <SelectItem value="mais8">Mais de 8h</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Dificuldades com o sono?</Label>
          <Input value={data.dificuldades_sono || ""} onChange={(e) => update("dificuldades_sono", e.target.value)} placeholder="Insônia, ronco, apneia..." />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Uso de substâncias ilícitas</Label>
        <Select value={data.substancias || ""} onValueChange={(v) => update("substancias", v)}>
          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="nunca">Nunca</SelectItem>
            <SelectItem value="passado">No passado</SelectItem>
            <SelectItem value="atual">Atualmente</SelectItem>
            <SelectItem value="prefiro_nao_responder">Prefiro não responder</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
