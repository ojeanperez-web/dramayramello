import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  data: any;
  onChange: (data: any) => void;
}

export default function StepDadosPessoais({ data, onChange }: Props) {
  const update = (field: string, value: string) => onChange({ ...data, [field]: value });

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-serif font-semibold">Dados Pessoais</h2>
      <p className="text-sm text-muted-foreground">Informações básicas para seu cadastro médico.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Data de Nascimento</Label>
          <Input type="date" value={data.data_nascimento || ""} onChange={(e) => update("data_nascimento", e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Gênero</Label>
          <Select value={data.genero || ""} onValueChange={(v) => update("genero", v)}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="feminino">Feminino</SelectItem>
              <SelectItem value="masculino">Masculino</SelectItem>
              <SelectItem value="outro">Outro</SelectItem>
              <SelectItem value="prefiro_nao_dizer">Prefiro não dizer</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Estado Civil</Label>
          <Select value={data.estado_civil || ""} onValueChange={(v) => update("estado_civil", v)}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="solteiro">Solteiro(a)</SelectItem>
              <SelectItem value="casado">Casado(a)</SelectItem>
              <SelectItem value="divorciado">Divorciado(a)</SelectItem>
              <SelectItem value="viuvo">Viúvo(a)</SelectItem>
              <SelectItem value="uniao_estavel">União Estável</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Profissão</Label>
          <Input value={data.profissao || ""} onChange={(e) => update("profissao", e.target.value)} placeholder="Ex: Professora, Engenheiro..." />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Endereço Completo</Label>
          <Input value={data.endereco || ""} onChange={(e) => update("endereco", e.target.value)} placeholder="Rua, número, bairro, cidade - UF" />
        </div>
        <div className="space-y-2">
          <Label>Telefone</Label>
          <Input value={data.telefone || ""} onChange={(e) => update("telefone", e.target.value)} placeholder="(00) 00000-0000" />
        </div>
        <div className="space-y-2">
          <Label>CPF</Label>
          <Input value={data.cpf || ""} onChange={(e) => update("cpf", e.target.value)} placeholder="000.000.000-00" />
        </div>
      </div>
    </div>
  );
}
