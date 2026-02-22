import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  data: any;
  onChange: (data: any) => void;
}

export default function StepSaudeMental({ data, onChange }: Props) {
  const update = (field: string, value: string) => onChange({ ...data, [field]: value });

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-serif font-semibold">Saúde Mental e Social</h2>
      <p className="text-sm text-muted-foreground">Sua saúde emocional é tão importante quanto a física.</p>

      <div className="space-y-2">
        <Label>Como você avalia sua saúde mental atualmente?</Label>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => update("avaliacao_mental", String(n))}
              className={`w-12 h-12 rounded-lg border text-sm font-medium transition-all ${
                data.avaliacao_mental === String(n)
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border hover:border-primary/50"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground px-1">
          <span>Muito ruim</span>
          <span>Excelente</span>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Nas últimas 2 semanas, sentiu-se triste ou desanimado(a)?</Label>
        <Select value={data.tristeza || ""} onValueChange={(v) => update("tristeza", v)}>
          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="nenhum">Nenhum dia</SelectItem>
            <SelectItem value="varios">Vários dias</SelectItem>
            <SelectItem value="metade">Mais da metade dos dias</SelectItem>
            <SelectItem value="quase_todos">Quase todos os dias</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Perdeu interesse ou prazer em fazer coisas?</Label>
        <Select value={data.perda_interesse || ""} onValueChange={(v) => update("perda_interesse", v)}>
          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="nenhum">Nenhum dia</SelectItem>
            <SelectItem value="varios">Vários dias</SelectItem>
            <SelectItem value="metade">Mais da metade dos dias</SelectItem>
            <SelectItem value="quase_todos">Quase todos os dias</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Como é sua rede de apoio?</Label>
        <Textarea value={data.rede_apoio || ""} onChange={(e) => update("rede_apoio", e.target.value)} placeholder="Família, amigos, comunidade religiosa..." rows={2} />
      </div>

      <div className="space-y-2">
        <Label>Situação de moradia</Label>
        <Select value={data.moradia || ""} onValueChange={(v) => update("moradia", v)}>
          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="propria">Casa própria</SelectItem>
            <SelectItem value="alugada">Alugada</SelectItem>
            <SelectItem value="familiar">Mora com familiares</SelectItem>
            <SelectItem value="outro">Outro</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Renda familiar aproximada</Label>
        <Select value={data.renda || ""} onValueChange={(v) => update("renda", v)}>
          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ate1">Até 1 salário mínimo</SelectItem>
            <SelectItem value="1a3">1 a 3 salários mínimos</SelectItem>
            <SelectItem value="3a5">3 a 5 salários mínimos</SelectItem>
            <SelectItem value="5a10">5 a 10 salários mínimos</SelectItem>
            <SelectItem value="mais10">Acima de 10 salários mínimos</SelectItem>
            <SelectItem value="prefiro_nao_responder">Prefiro não responder</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
