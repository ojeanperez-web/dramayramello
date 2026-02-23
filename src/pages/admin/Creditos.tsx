import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Ticket, Plus, Trash2, Search } from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

interface Credit {
  id: string;
  patient_id: string;
  credit_type: string;
  total: number;
  used: number;
  source: string;
  expires_at: string;
  created_at: string;
  patients?: { full_name: string; email: string | null };
}

interface Patient {
  id: string;
  full_name: string;
  email: string | null;
}

const sourceLabels: Record<string, string> = {
  essencial: "Essencial",
  completo: "Completo",
  cuidado_total: "Cuidado Total",
  avulsa_online: "Avulsa Online",
  avulsa_presencial: "Avulsa Presencial",
  manual: "Manual",
};

export default function Creditos() {
  const { toast } = useToast();
  const [credits, setCredits] = useState<Credit[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  // Add form state
  const [formPatientId, setFormPatientId] = useState("");
  const [formType, setFormType] = useState<"online" | "presencial">("online");
  const [formTotal, setFormTotal] = useState(1);
  const [formSource, setFormSource] = useState("manual");
  const [formExpiryMonths, setFormExpiryMonths] = useState(12);
  const [submitting, setSubmitting] = useState(false);

  const fetchCredits = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("consultation_credits")
      .select("*, patients(full_name, email)")
      .order("created_at", { ascending: false });
    setCredits((data as any[]) ?? []);
    setLoading(false);
  };

  const fetchPatients = async () => {
    const { data } = await supabase
      .from("patients")
      .select("id, full_name, email")
      .eq("active", true)
      .order("full_name");
    setPatients(data ?? []);
  };

  useEffect(() => {
    fetchCredits();
    fetchPatients();
  }, []);

  const handleAdd = async () => {
    if (!formPatientId) return;
    setSubmitting(true);
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + formExpiryMonths);

    const { error } = await supabase.from("consultation_credits").insert({
      patient_id: formPatientId,
      credit_type: formType,
      total: formTotal,
      used: 0,
      source: formSource,
      expires_at: expiresAt.toISOString(),
    });

    setSubmitting(false);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Crédito adicionado" });
    setShowAddModal(false);
    setFormPatientId("");
    setFormTotal(1);
    fetchCredits();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("consultation_credits").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Crédito removido" });
    setCredits((prev) => prev.filter((c) => c.id !== id));
  };

  const filtered = credits.filter((c) => {
    if (!search) return true;
    const name = c.patients?.full_name?.toLowerCase() || "";
    const email = c.patients?.email?.toLowerCase() || "";
    return name.includes(search.toLowerCase()) || email.includes(search.toLowerCase());
  });

  const isExpired = (d: string) => new Date(d) < new Date();

  // Summary stats
  const activeCredits = credits.filter((c) => !isExpired(c.expires_at) && c.used < c.total);
  const totalAvailable = activeCredits.reduce((sum, c) => sum + (c.total - c.used), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold">Créditos de Consulta</h1>
          <p className="text-muted-foreground text-sm mt-1">Gerencie os créditos de consulta dos pacientes.</p>
        </div>
        <Button onClick={() => setShowAddModal(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Adicionar Crédito
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalAvailable}</p>
              <p className="text-xs text-muted-foreground">Créditos disponíveis</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{activeCredits.filter((c) => c.credit_type === "online").reduce((s, c) => s + (c.total - c.used), 0)}</p>
              <p className="text-xs text-muted-foreground">Online</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{activeCredits.filter((c) => c.credit_type === "presencial").reduce((s, c) => s + (c.total - c.used), 0)}</p>
              <p className="text-xs text-muted-foreground">Presencial</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar paciente..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paciente</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead>Usado</TableHead>
                <TableHead>Expira</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Carregando...</TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Nenhum crédito encontrado.</TableCell>
                </TableRow>
              ) : (
                filtered.map((c) => {
                  const expired = isExpired(c.expires_at);
                  const exhausted = c.used >= c.total;
                  return (
                    <TableRow key={c.id} className={expired || exhausted ? "opacity-60" : ""}>
                      <TableCell>
                        <p className="font-medium text-sm">{c.patients?.full_name || "—"}</p>
                        <p className="text-xs text-muted-foreground">{c.patients?.email || ""}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.credit_type === "online" ? "secondary" : "outline"}>
                          {c.credit_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{sourceLabels[c.source] || c.source}</TableCell>
                      <TableCell className="text-sm font-medium">{c.used}/{c.total}</TableCell>
                      <TableCell className="text-sm">
                        {format(new Date(c.expires_at), "dd/MM/yyyy")}
                      </TableCell>
                      <TableCell>
                        {expired ? (
                          <Badge variant="destructive">Expirado</Badge>
                        ) : exhausted ? (
                          <Badge variant="secondary">Esgotado</Badge>
                        ) : (
                          <Badge className="bg-green-500/10 text-green-700 border-green-200">Ativo</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(c.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Crédito Manual</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Paciente</Label>
              <Select value={formPatientId} onValueChange={setFormPatientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o paciente" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={formType} onValueChange={(v) => setFormType(v as "online" | "presencial")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="presencial">Presencial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Quantidade</Label>
                <Input type="number" min={1} max={10} value={formTotal} onChange={(e) => setFormTotal(Number(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Origem</Label>
                <Select value={formSource} onValueChange={setFormSource}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual</SelectItem>
                    <SelectItem value="essencial">Essencial</SelectItem>
                    <SelectItem value="completo">Completo</SelectItem>
                    <SelectItem value="cuidado_total">Cuidado Total</SelectItem>
                    <SelectItem value="avulsa_online">Avulsa Online</SelectItem>
                    <SelectItem value="avulsa_presencial">Avulsa Presencial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Validade (meses)</Label>
                <Input type="number" min={1} max={24} value={formExpiryMonths} onChange={(e) => setFormExpiryMonths(Number(e.target.value))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddModal(false)}>Cancelar</Button>
            <Button onClick={handleAdd} disabled={!formPatientId || submitting}>
              {submitting ? "Salvando..." : "Adicionar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
