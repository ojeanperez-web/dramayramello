import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, CreditCard, ArrowUpRight, ArrowDownRight, Search, Calendar, Tag, Package } from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths, isWithinInterval } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import { SignupInviteCard } from "@/components/admin/SignupInviteCard";

interface Payment {
  id: string;
  product_name: string;
  amount_total: number;
  currency: string;
  status: string;
  stripe_customer_email: string | null;
  created_at: string;
  patient_id: string | null;
  coupon_code: string | null;
  discount_amount: number;
  patients?: { full_name: string } | null;
}

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  paid: { label: "Pago", variant: "default" },
  refunded: { label: "Reembolsado", variant: "destructive" },
  pending: { label: "Pendente", variant: "outline" },
  expired: { label: "Expirado", variant: "secondary" },
};

const CHART_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--secondary))",
  "hsl(25 60% 55%)",
  "hsl(150 40% 50%)",
  "hsl(200 50% 50%)",
  "hsl(280 40% 55%)",
];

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

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.product_name.toLowerCase().includes(q) ||
          p.stripe_customer_email?.toLowerCase().includes(q) ||
          (p.patients as any)?.full_name?.toLowerCase().includes(q) ||
          p.coupon_code?.toLowerCase().includes(q)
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
    const totalDiscount = paidPayments.reduce((sum, p) => sum + (p.discount_amount || 0), 0);

    return { totalRevenue, thisMonthRevenue, lastMonthRevenue, growth, totalTransactions: paidPayments.length, totalDiscount };
  }, [payments]);

  // Revenue chart: last 6 months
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
      months.push({ month: format(d, "MMM", { locale: ptBR }), receita: revenue / 100 });
    }
    return months;
  }, [payments]);

  // Product performance data
  const productData = useMemo(() => {
    const paidPayments = payments.filter((p) => p.status === "paid");
    const productMap = new Map<string, { revenue: number; count: number }>();

    paidPayments.forEach((p) => {
      const existing = productMap.get(p.product_name) || { revenue: 0, count: 0 };
      productMap.set(p.product_name, { revenue: existing.revenue + p.amount_total, count: existing.count + 1 });
    });

    return Array.from(productMap.entries())
      .map(([name, data]) => ({ name, revenue: data.revenue / 100, count: data.count }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [payments]);

  // Coupon usage data
  const couponData = useMemo(() => {
    const paidPayments = payments.filter((p) => p.status === "paid");
    const withCoupon = paidPayments.filter((p) => p.coupon_code);
    const couponMap = new Map<string, { count: number; totalDiscount: number }>();

    withCoupon.forEach((p) => {
      const code = p.coupon_code!;
      const existing = couponMap.get(code) || { count: 0, totalDiscount: 0 };
      couponMap.set(code, { count: existing.count + 1, totalDiscount: existing.totalDiscount + (p.discount_amount || 0) });
    });

    return {
      totalWithCoupon: withCoupon.length,
      totalWithout: paidPayments.length - withCoupon.length,
      coupons: Array.from(couponMap.entries())
        .map(([code, data]) => ({ code, count: data.count, totalDiscount: data.totalDiscount / 100 }))
        .sort((a, b) => b.count - a.count),
    };
  }, [payments]);

  const couponPieData = useMemo(() => {
    if (couponData.coupons.length === 0 && couponData.totalWithout === 0) return [];
    const items = couponData.coupons.map((c) => ({ name: c.code, value: c.count }));
    if (couponData.totalWithout > 0) {
      items.push({ name: "Sem cupom", value: couponData.totalWithout });
    }
    return items;
  }, [couponData]);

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

      <SignupInviteCard />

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
                <CreditCard className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Transações Pagas</p>
            <p className="text-2xl font-serif font-bold text-foreground mt-1">{stats.totalTransactions}</p>
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
                <Tag className="h-5 w-5 text-destructive" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">Descontos Concedidos</p>
            <p className="text-2xl font-serif font-bold text-foreground mt-1">{formatCurrency(stats.totalDiscount)}</p>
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

      {/* Product Performance + Coupon Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Product Performance */}
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" />
              Performance por Produto
            </CardTitle>
          </CardHeader>
          <CardContent>
            {productData.length === 0 ? (
              <div className="text-center py-10">
                <Package className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Nenhuma venda registrada.</p>
              </div>
            ) : (
              <>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productData} layout="vertical" margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${v}`} />
                      <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={120} />
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "13px" }}
                        formatter={(value: number) => [`R$ ${value.toFixed(2)}`, "Receita"]}
                      />
                      <Bar dataKey="revenue" fill="hsl(var(--secondary))" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 space-y-2">
                  {productData.map((p, i) => (
                    <div key={p.name} className="flex items-center justify-between text-sm py-1.5 px-2 rounded-lg hover:bg-accent/30">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="font-medium text-foreground">{p.name}</span>
                      </div>
                      <div className="flex items-center gap-4 text-muted-foreground">
                        <span className="text-xs">{p.count} venda{p.count !== 1 ? "s" : ""}</span>
                        <span className="font-medium text-foreground">R$ {p.revenue.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Coupon Usage */}
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <Tag className="w-4 h-4 text-destructive" />
              Uso de Cupons
            </CardTitle>
          </CardHeader>
          <CardContent>
            {couponPieData.length === 0 ? (
              <div className="text-center py-10">
                <Tag className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Nenhum uso de cupom registrado.</p>
                <p className="text-xs text-muted-foreground mt-1">Os cupons aparecerão aqui quando forem utilizados em compras.</p>
              </div>
            ) : (
              <>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={couponPieData}
                        cx="50%"
                        cy="50%"
                        outerRadius={85}
                        innerRadius={50}
                        dataKey="value"
                        paddingAngle={2}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        labelLine={false}
                      >
                        {couponPieData.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "13px" }}
                        formatter={(value: number) => [`${value} uso${value !== 1 ? "s" : ""}`, "Quantidade"]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 space-y-2">
                  {couponData.coupons.map((c, i) => (
                    <div key={c.code} className="flex items-center justify-between text-sm py-1.5 px-2 rounded-lg hover:bg-accent/30">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <Badge variant="outline" className="text-xs font-mono">{c.code}</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-muted-foreground">
                        <span className="text-xs">{c.count}x usado</span>
                        <span className="font-medium text-foreground">-R$ {c.totalDiscount.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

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
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground hidden md:table-cell">Cupom</th>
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
                        <td className="py-3 px-2 hidden md:table-cell">
                          {p.coupon_code ? (
                            <Badge variant="outline" className="text-[10px] font-mono">{p.coupon_code}</Badge>
                          ) : (
                            <span className="text-muted-foreground/40">—</span>
                          )}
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
