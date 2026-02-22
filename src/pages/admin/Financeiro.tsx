import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, CreditCard, ArrowUpRight, ArrowDownRight, Search, Calendar } from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths, isWithinInterval } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface Payment {
  id: string;
  product_name: string;
  amount_total: number;
  currency: string;
  status: string;
  stripe_customer_email: string | null;
  created_at: string;
  patient_id: string | null;
  patients?: { full_name: string } | null;
}

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  paid: { label: "Pago", variant: "default" },
  refunded: { label: "Reembolsado", variant: "destructive" },
  pending: { label: "Pendente", variant: "outline" },
  expired: { label: "Expirado", variant: "secondary" },
};

export default function Financeiro() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [periodFilter, setPeriodFilter] = useState("all");

  useEffect(() => {
    const fetchPayments = async () => {
      const { data } = await supabase
        .from("payments")
        .select("*, patients(full_name)")
        .order("created_at", { ascending: false });
      setPayments((data as Payment[]) || []);
      setLoading(false);
    };
    fetchPayments();
  }, []);

  const filteredPayments = useMemo(() => {
    let filtered = payments;

    // Period filter
    if (periodFilter !== "all") {
      const now = new Date();
      let start: Date;
      if (periodFilter === "this_month") {
        start = startOfMonth(now);
      } else if (periodFilter === "last_month") {
        start = startOfMonth(subMonths(now, 1));
      } else {
        start = subMonths(now, 3);
      }
      const end = periodFilter === "last_month" ? endOfMonth(subMonths(now, 1)) : now;
      filtered = filtered.filter((p) =>
        isWithinInterval(new Date(p.created_at), { start, end })
      );
    }

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.product_name.toLowerCase().includes(q) ||
          p.stripe_customer_email?.toLowerCase().includes(q) ||
          (p.patients as any)?.full_name?.toLowerCase().includes(q)
      );
    }

    return filtered;
  }, [payments, search, periodFilter]);

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonthStart = startOfMonth(now);
    const lastMonthStart = startOfMonth(subMonths(now, 1));
    const lastMonthEnd = endOfMonth(subMonths(now, 1));

    const paidPayments = payments.filter((p) => p.status === "paid");

    const totalRevenue = paidPayments.reduce((sum, p) => sum + p.amount_total, 0);

    const thisMonthRevenue = paidPayments
      .filter((p) => new Date(p.created_at) >= thisMonthStart)
      .reduce((sum, p) => sum + p.amount_total, 0);

    const lastMonthRevenue = paidPayments
      .filter((p) => isWithinInterval(new Date(p.created_at), { start: lastMonthStart, end: lastMonthEnd }))
      .reduce((sum, p) => sum + p.amount_total, 0);

    const growth = lastMonthRevenue > 0 ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 : 0;

    return { totalRevenue, thisMonthRevenue, lastMonthRevenue, growth, totalTransactions: paidPayments.length };
  }, [payments]);

  // Chart data: last 6 months revenue
  const chartData = useMemo(() => {
    const now = new Date();
    const months: { month: string; receita: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = subMonths(now, i);
      const start = startOfMonth(d);
      const end = endOfMonth(d);
      const revenue = payments
        .filter((p) => p.status === "paid" && isWithinInterval(new Date(p.created_at), { start, end }))
        .reduce((sum, p) => sum + p.amount_total, 0);

      months.push({
        month: format(d, "MMM", { locale: ptBR }),
        receita: revenue / 100,
      });
    }
    return months;
  }, [payments]);

  const formatCurrency = (cents: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-serif font-bold text-foreground">Financeiro</h1>
        <p className="text-sm text-muted-foreground">Receitas e relatórios de pagamentos</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-border bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <DollarSign className="h-5 w-5 text-primary" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Receita Total</p>
            <p className="text-2xl font-serif font-bold text-foreground mt-1">{formatCurrency(stats.totalRevenue)}</p>
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/10">
                <TrendingUp className="h-5 w-5 text-secondary" />
              </div>
              {stats.growth !== 0 && (
                <Badge variant={stats.growth > 0 ? "default" : "destructive"} className="text-[10px] gap-0.5">
                  {stats.growth > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {Math.abs(stats.growth).toFixed(0)}%
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">Receita do Mês</p>
            <p className="text-2xl font-serif font-bold text-foreground mt-1">{formatCurrency(stats.thisMonthRevenue)}</p>
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent">
                <Calendar className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Mês Anterior</p>
            <p className="text-2xl font-serif font-bold text-foreground mt-1">{formatCurrency(stats.lastMonthRevenue)}</p>
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <CreditCard className="h-5 w-5 text-primary" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Transações Pagas</p>
            <p className="text-2xl font-serif font-bold text-foreground mt-1">{stats.totalTransactions}</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue chart */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-serif">Receita — Últimos 6 Meses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${v}`} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "13px" }}
                  formatter={(value: number) => [`R$ ${value.toFixed(2)}`, "Receita"]}
                />
                <Bar dataKey="receita" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Payments list */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-base font-serif">Histórico de Pagamentos</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-9 w-48"
                />
              </div>
              <Select value={periodFilter} onValueChange={setPeriodFilter}>
                <SelectTrigger className="h-9 w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="this_month">Este mês</SelectItem>
                  <SelectItem value="last_month">Mês anterior</SelectItem>
                  <SelectItem value="last_3">Últimos 3 meses</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredPayments.length === 0 ? (
            <div className="text-center py-10">
              <CreditCard className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Nenhum pagamento encontrado.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Data</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Produto</th>
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden sm:table-cell">Cliente</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Valor</th>
                    <th className="text-center py-3 px-2 font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.map((p) => {
                    const s = statusLabels[p.status] || { label: p.status, variant: "outline" as const };
                    const clientName = (p.patients as any)?.full_name || p.stripe_customer_email || "—";
                    return (
                      <tr key={p.id} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                        <td className="py-3 px-2 text-foreground whitespace-nowrap">
                          {format(new Date(p.created_at), "dd/MM/yyyy")}
                        </td>
                        <td className="py-3 px-2 text-foreground font-medium">{p.product_name}</td>
                        <td className="py-3 px-2 text-muted-foreground hidden sm:table-cell truncate max-w-[200px]">
                          {clientName}
                        </td>
                        <td className="py-3 px-2 text-foreground font-medium text-right whitespace-nowrap">
                          {formatCurrency(p.amount_total)}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <Badge variant={s.variant} className="text-[10px]">{s.label}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
