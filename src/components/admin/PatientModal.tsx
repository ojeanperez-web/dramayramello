import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface PatientModalProps {
  open: boolean;
  onClose: () => void;
  patient?: any;
  onSaved: () => void;
}

export function PatientModal({ open, onClose, patient, onSaved }: PatientModalProps) {
  const isEdit = !!patient;
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: patient?.full_name || "",
    cpf: patient?.cpf || "",
    phone: patient?.phone || "",
    email: patient?.email || "",
    date_of_birth: patient?.date_of_birth || "",
    gender: patient?.gender || "",
    address: patient?.address || "",
    program: patient?.program || "",
    allergies: patient?.allergies?.join(", ") || "",
    comorbidities: patient?.comorbidities?.join(", ") || "",
    observations: patient?.observations || "",
  });

  // Reset form when patient changes
  useState(() => {
    if (patient) {
      setForm({
        full_name: patient.full_name || "",
        cpf: patient.cpf || "",
        phone: patient.phone || "",
        email: patient.email || "",
        date_of_birth: patient.date_of_birth || "",
        gender: patient.gender || "",
        address: patient.address || "",
        program: patient.program || "",
        allergies: patient.allergies?.join(", ") || "",
        comorbidities: patient.comorbidities?.join(", ") || "",
        observations: patient.observations || "",
      });
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const data = {
      full_name: form.full_name,
      cpf: form.cpf || null,
      phone: form.phone || null,
      email: form.email || null,
      date_of_birth: form.date_of_birth || null,
      gender: form.gender || null,
      address: form.address || null,
      program: form.program || null,
      allergies: form.allergies ? form.allergies.split(",").map((s: string) => s.trim()) : [],
      comorbidities: form.comorbidities ? form.comorbidities.split(",").map((s: string) => s.trim()) : [],
      observations: form.observations || null,
    };

    if (isEdit) {
      const { error } = await supabase.from("patients").update(data).eq("id", patient.id);
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); }
      else { toast({ title: "Paciente atualizado" }); }
    } else {
      const { error } = await supabase.from("patients").insert(data);
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); }
      else { toast({ title: "Paciente cadastrado" }); }
    }

    setLoading(false);
    onSaved();
    onClose();
  };

  const update = (field: string, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">
            {isEdit ? "Editar Paciente" : "Novo Paciente"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nome completo *</Label>
              <Input value={form.full_name} onChange={(e) => update("full_name", e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>CPF</Label>
              <Input value={form.cpf} onChange={(e) => update("cpf", e.target.value)} placeholder="000.000.000-00" />
            </div>
            <div className="space-y-2">
              <Label>Telefone</Label>
              <Input value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="(11) 99999-0000" />
            </div>
            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Data de nascimento</Label>
              <Input type="date" value={form.date_of_birth} onChange={(e) => update("date_of_birth", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Gênero</Label>
              <Select value={form.gender} onValueChange={(v) => update("gender", v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="feminino">Feminino</SelectItem>
                  <SelectItem value="masculino">Masculino</SelectItem>
                  <SelectItem value="outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Endereço</Label>
              <Input value={form.address} onChange={(e) => update("address", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Programa</Label>
              <Select value={form.program} onValueChange={(v) => update("program", v)}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="essencial">Essencial</SelectItem>
                  <SelectItem value="completo">Completo</SelectItem>
                  <SelectItem value="premium">Premium</SelectItem>
                  <SelectItem value="familia">Família</SelectItem>
                  <SelectItem value="avulso">Avulso</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Alergias (separadas por vírgula)</Label>
            <Input value={form.allergies} onChange={(e) => update("allergies", e.target.value)} placeholder="Penicilina, Dipirona..." />
          </div>

          <div className="space-y-2">
            <Label>Comorbidades (separadas por vírgula)</Label>
            <Input value={form.comorbidities} onChange={(e) => update("comorbidities", e.target.value)} placeholder="Hipertensão, Diabetes..." />
          </div>

          <div className="space-y-2">
            <Label>Observações</Label>
            <Textarea value={form.observations} onChange={(e) => update("observations", e.target.value)} rows={3} />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Salvando..." : isEdit ? "Atualizar" : "Cadastrar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
