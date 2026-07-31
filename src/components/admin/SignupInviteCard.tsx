import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Link2, Copy, Check } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const PRODUCTS = [
  { priceId: "price_1T3jOm44m5fEdcfkynBXFbrK", label: "Programa Essencial" },
  { priceId: "price_1T3j6D44m5fEdcfkdG5yPBbX", label: "Programa Completo" },
  { priceId: "price_1T3j8V44m5fEdcfk6geqNzim", label: "Programa Cuidado Total" },
  { priceId: "price_1T3jYl44m5fEdcfk5WNkPgA4", label: "Consulta Avulsa Online" },
  { priceId: "price_1T3jZk44m5fEdcfk3D7Njs4i", label: "Consulta Avulsa Presencial" },
];

interface Invite {
  id: string;
  token: string;
  email: string | null;
  product_name: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

export function SignupInviteCard() {
  const { toast } = useToast();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [priceId, setPriceId] = useState(PRODUCTS[0].priceId);
  const [submitting, setSubmitting] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchInvites = async () => {
    const { data } = await supabase
      .from("signup_invites")
      .select("id, token, email, product_name, expires_at, used_at, created_at")
      .order("created_at", { ascending: false })
      .limit(20);
    setInvites((data as Invite[]) || []);
  };

  useEffect(() => {
    fetchInvites();
  }, []);

  const linkFor = (token: string) => `${window.location.origin}/cadastro?invite=${token}`;

  const copy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast({ title: "Link copiado!" });
  };

  const handleGenerate = async () => {
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-signup-invite", {
        body: { email: email.trim() || null, priceId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setGeneratedLink(linkFor(data.token));
      await fetchInvites();
    } catch (err: any) {
      toast({
        title: "Erro ao gerar link",
        description: err.message || "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const statusOf = (inv: Invite) => {
    if (inv.used_at) return { label: "Usado", variant: "secondary" as const };
    if (new Date(inv.expires_at) < new Date()) return { label: "Expirado", variant: "outline" as const };
    return { label: "Ativo", variant: "default" as const };
  };

  const reset = () => {
    setGeneratedLink(null);
    setEmail("");
    setPriceId(PRODUCTS[0].priceId);
  };

  return (
    <Card className="border border-border bg-card shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <Link2 className="w-4 h-4 text-primary" />
              Links de Cadastro (boleto compensado)
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Gere um link para liberar o acesso de quem pagou por boleto.
            </p>
          </div>
          <Button
            className="rounded-full gap-2"
            onClick={() => { reset(); setOpen(true); }}
          >
            <Link2 className="w-4 h-4" /> Gerar link de cadastro
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {invites.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum link gerado ainda.
          </p>
        ) : (
          <div className="space-y-2">
            {invites.map((inv) => {
              const st = statusOf(inv);
              return (
                <div
                  key={inv.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 px-3 rounded-lg hover:bg-accent/30"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {inv.email || "Sem e-mail"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {inv.product_name} · expira em{" "}
                      {format(new Date(inv.expires_at), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={st.variant} className="text-[10px]">{st.label}</Badge>
                    {!inv.used_at && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full gap-1 text-xs"
                        onClick={() => copy(linkFor(inv.token), inv.id)}
                      >
                        {copiedId === inv.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        Copiar
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">Gerar link de cadastro</DialogTitle>
            <DialogDescription>
              O paciente usará este link para criar a conta já com os créditos do plano liberados.
            </DialogDescription>
          </DialogHeader>

          {generatedLink ? (
            <div className="space-y-4">
              <div className="bg-accent/40 rounded-lg p-3 break-all text-xs font-mono">
                {generatedLink}
              </div>
              <Button
                className="w-full rounded-full gap-2"
                onClick={() => copy(generatedLink, "new")}
              >
                <Copy className="w-4 h-4" /> Copiar link
              </Button>
              <p className="text-xs text-muted-foreground">
                Válido por 7 dias e de uso único.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="invite-email">E-mail do paciente (opcional)</Label>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder="paciente@email.com"
                  value={email}
                  maxLength={255}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Plano / consulta adquirida</Label>
                <Select value={priceId} onValueChange={setPriceId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRODUCTS.map((p) => (
                      <SelectItem key={p.priceId} value={p.priceId}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <DialogFooter>
            {generatedLink ? (
              <Button variant="outline" className="rounded-full" onClick={() => setOpen(false)}>
                Fechar
              </Button>
            ) : (
              <Button className="rounded-full" onClick={handleGenerate} disabled={submitting}>
                {submitting ? "Gerando..." : "Gerar link"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}