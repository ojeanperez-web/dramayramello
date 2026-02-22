import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { PatientModal } from "@/components/admin/PatientModal";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Patient = {
  id: string; full_name: string; cpf: string | null; phone: string | null;
  email: string | null; program: string | null; active: boolean;
};

const filters = [
  { label: "Todos", value: "all" },
  { label: "Em programa", value: "program" },
  { label: "Família", value: "familia" },
  { label: "Avulsos", value: "avulso" },
];

const programLabels: Record<string, string> = {
  essencial: "Essencial", completo: "Completo", premium: "Premium",
  familia: "Família", avulso: "Avulso",
};

export default function Pacientes() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => { fetchPatients(); }, [filter]);

  const fetchPatients = async () => {
    let query = supabase.from("patients").select("id, full_name, cpf, phone, email, program, active").order("full_name");

    if (filter === "program") query = query.not("program", "is", null).not("program", "eq", "avulso");
    else if (filter === "familia") query = query.eq("program", "familia");
    else if (filter === "avulso") query = query.or("program.is.null,program.eq.avulso");

    const { data } = await query;
    setPatients(data ?? []);
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await supabase.from("patients").delete().eq("id", deleteId);
    toast({ title: "Paciente removido" });
    setDeleteId(null);
    fetchPatients();
  };

  const handleEdit = async (id: string) => {
    const { data } = await supabase.from("patients").select("*").eq("id", id).single();
    setEditingPatient(data);
    setModalOpen(true);
  };

  const filtered = patients.filter((p) =>
    p.full_name.toLowerCase().includes(search.toLowerCase()) ||
    p.cpf?.includes(search) ||
    p.phone?.includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-bold">Pacientes</h1>
        <Button onClick={() => { setEditingPatient(null); setModalOpen(true); }} className="gap-2">
          <Plus className="w-4 h-4" /> Novo Paciente
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Button
            key={f.value}
            variant={filter === f.value ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f.value)}
            className="rounded-full"
          >
            {f.label}
          </Button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome, CPF ou telefone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-accent/50">
            <tr>
              <th className="text-left p-3 font-medium">Nome</th>
              <th className="text-left p-3 font-medium hidden md:table-cell">CPF</th>
              <th className="text-left p-3 font-medium hidden md:table-cell">Telefone</th>
              <th className="text-left p-3 font-medium">Programa</th>
              <th className="text-right p-3 font-medium">Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Carregando...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Nenhum paciente encontrado.</td></tr>
            ) : (
              filtered.map((p) => (
                <tr key={p.id} className="border-t border-border hover:bg-accent/30 cursor-pointer" onClick={() => navigate(`/admin/pacientes/${p.id}`)}>
                  <td className="p-3 font-medium">{p.full_name}</td>
                  <td className="p-3 text-muted-foreground hidden md:table-cell">{p.cpf || "—"}</td>
                  <td className="p-3 text-muted-foreground hidden md:table-cell">{p.phone || "—"}</td>
                  <td className="p-3">
                    {p.program ? (
                      <Badge variant="secondary" className="rounded-full text-xs">
                        {programLabels[p.program] || p.program}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(p.id)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteId(p.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PatientModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingPatient(null); }}
        patient={editingPatient}
        onSaved={fetchPatients}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este paciente? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
