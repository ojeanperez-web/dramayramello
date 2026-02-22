import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  data: any;
  onChange: (data: any) => void;
  genero: string;
}

export default function StepSaudeGenero({ data, onChange, genero }: Props) {
  const update = (field: string, value: string) => onChange({ ...data, [field]: value });

  if (genero === "masculino") {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-serif font-semibold">Saúde do Homem</h2>
        <p className="text-sm text-muted-foreground">Informações específicas de saúde masculina.</p>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Já realizou exame de PSA?</Label>
            <Select value={data.psa || ""} onValueChange={(v) => update("psa", v)}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sim">Sim</SelectItem>
                <SelectItem value="nao">Não</SelectItem>
                <SelectItem value="nao_sei">Não sei</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {data.psa === "sim" && (
            <div className="space-y-2">
              <Label>Quando e qual o resultado?</Label>
              <Input value={data.psa_detalhe || ""} onChange={(e) => update("psa_detalhe", e.target.value)} placeholder="Ex: 2024, resultado normal" />
            </div>
          )}
          <div className="space-y-2">
            <Label>Queixas urinárias?</Label>
            <Textarea value={data.queixas_urinarias || ""} onChange={(e) => update("queixas_urinarias", e.target.value)} placeholder="Dificuldade para urinar, jato fraco, acordar à noite para urinar..." rows={2} />
          </div>
        </div>
      </div>
    );
  }

  if (genero === "feminino") {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-serif font-semibold">Saúde da Mulher</h2>
        <p className="text-sm text-muted-foreground">Informações específicas de saúde feminina.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Idade da primeira menstruação (menarca)</Label>
            <Input value={data.menarca || ""} onChange={(e) => update("menarca", e.target.value)} placeholder="Ex: 12 anos" />
          </div>
          <div className="space-y-2">
            <Label>Ciclo menstrual</Label>
            <Select value={data.ciclo_menstrual || ""} onValueChange={(v) => update("ciclo_menstrual", v)}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="regular">Regular</SelectItem>
                <SelectItem value="irregular">Irregular</SelectItem>
                <SelectItem value="menopausa">Menopausa</SelectItem>
                <SelectItem value="nao_menstruo">Não menstruo (outro motivo)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Gestações</Label>
            <Input value={data.gestacoes || ""} onChange={(e) => update("gestacoes", e.target.value)} placeholder="Ex: 2 gestações, 2 partos, 0 abortos" />
          </div>
          <div className="space-y-2">
            <Label>Método contraceptivo atual</Label>
            <Input value={data.contraceptivo || ""} onChange={(e) => update("contraceptivo", e.target.value)} placeholder="Ex: DIU, pílula, nenhum..." />
          </div>
          <div className="space-y-2">
            <Label>Último exame preventivo</Label>
            <Input value={data.ultimo_preventivo || ""} onChange={(e) => update("ultimo_preventivo", e.target.value)} placeholder="Ex: Janeiro/2024" />
          </div>
          <div className="space-y-2">
            <Label>Última mamografia</Label>
            <Input value={data.ultima_mamografia || ""} onChange={(e) => update("ultima_mamografia", e.target.value)} placeholder="Ex: Março/2024, resultado normal" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-serif font-semibold">Saúde Específica</h2>
      <p className="text-sm text-muted-foreground">Informações adicionais de saúde.</p>
      <div className="space-y-2">
        <Label>Há algo específico sobre sua saúde que gostaria de relatar?</Label>
        <Textarea value={data.saude_especifica || ""} onChange={(e) => update("saude_especifica", e.target.value)} placeholder="Compartilhe informações relevantes..." rows={4} />
      </div>
    </div>
  );
}
