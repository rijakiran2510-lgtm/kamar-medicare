import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Package, AlertTriangle, CalendarClock, Wallet, Plus, Boxes, ShieldAlert, Receipt, TrendingUp, BadgeDollarSign,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
  LineChart, Line,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPKR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard")({ component: Dashboard });

type Med = { id: string; name: string; expiry_date: string; cost_price: number; selling_price: number; stock: number };
type Sale = { id: string; created_at: string; total: number; profit: number };
type SaleItem = { medicine_name: string; quantity: number; line_total: number; line_profit: number; created_at?: string };
type PO = { total_amount: number; amount_paid: number };

const MS_DAY = 86400000;

function Dashboard() {
  const [meds, setMeds] = useState<Med[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [items, setItems] = useState<SaleItem[]>([]);
  const [pos, setPOs] = useState<PO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const since = new Date(Date.now() - 30 * MS_DAY).toISOString();
      const [m, s, i, p] = await Promise.all([
        supabase.from("medicines").select("id,name,expiry_date,cost_price,selling_price,stock"),
        supabase.from("sales").select("id,created_at,total,profit").gte("created_at", since),
        supabase.from("sale_items").select("medicine_name,quantity,line_total,line_profit,created_at,sales!inner(created_at)").gte("created_at", since),
        supabase.from("purchase_orders").select("total_amount,amount_paid"),
      ]);
      setMeds((m.data as Med[]) ?? []);
      setSales((s.data as Sale[]) ?? []);
      setItems((i.data as SaleItem[]) ?? []);
      setPOs((p.data as PO[]) ?? []);
      setLoading(false);
    })();
  }, []);

  const stats = useMemo(() => {
    const now = Date.now();
    const in30 = now + 30 * MS_DAY;
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(); startOfWeek.setDate(startOfWeek.getDate() - 7);

    const lowList = meds.filter((x) => x.stock < 10).sort((a, b) => a.stock - b.stock);
    const expiryList = meds.filter((x) => new Date(x.expiry_date).getTime() <= in30).sort((a, b) => +new Date(a.expiry_date) - +new Date(b.expiry_date));
    const expired = meds.filter((x) => new Date(x.expiry_date).getTime() < now).length;

    const todaySales = sales.filter((s) => new Date(s.created_at) >= startOfDay);
    const weekSales = sales.filter((s) => new Date(s.created_at) >= startOfWeek);
    const monthSales = sales.filter((s) => new Date(s.created_at) >= startOfMonth);

    const sum = (arr: Sale[], k: "total" | "profit") => arr.reduce((s, x) => s + Number(x[k]), 0);
    const pendingDues = pos.reduce((s, p) => s + Math.max(Number(p.total_amount) - Number(p.amount_paid), 0), 0);

    // Daily sales last 7 days for chart
    const dayMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0, 0, 0, 0);
      dayMap.set(d.toISOString().slice(0, 10), 0);
    }
    sales.forEach((s) => {
      const k = new Date(s.created_at).toISOString().slice(0, 10);
      if (dayMap.has(k)) dayMap.set(k, (dayMap.get(k) ?? 0) + Number(s.total));
    });
    const dailySeries = [...dayMap.entries()].map(([k, v]) => ({ day: k.slice(5), revenue: v }));

    // Best sellers (this period)
    const sellMap = new Map<string, { qty: number; revenue: number; profit: number }>();
    items.forEach((it) => {
      const cur = sellMap.get(it.medicine_name) ?? { qty: 0, revenue: 0, profit: 0 };
      cur.qty += it.quantity; cur.revenue += Number(it.line_total); cur.profit += Number(it.line_profit);
      sellMap.set(it.medicine_name, cur);
    });
    const bestSellers = [...sellMap.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.revenue - a.revenue).slice(0, 6);

    return {
      total: meds.length,
      lowStock: lowList.length, expiring: Math.max(expiryList.length - expired, 0), expired,
      inventoryValue: meds.reduce((s, m) => s + Number(m.cost_price) * m.stock, 0),
      lowList, expiryList,
      todayRevenue: sum(todaySales, "total"), todayProfit: sum(todaySales, "profit"),
      weekRevenue: sum(weekSales, "total"), weekProfit: sum(weekSales, "profit"),
      monthRevenue: sum(monthSales, "total"), monthProfit: sum(monthSales, "profit"),
      pendingDues,
      dailySeries, bestSellers,
    };
  }, [meds, sales, items, pos]);

  const cards = [
    { label: "Total medicines", value: String(stats.total), icon: Package, accent: "from-primary/15 to-primary/5", iconClass: "text-primary" },
    { label: "Low stock", value: String(stats.lowStock), icon: AlertTriangle, accent: "from-destructive/15 to-destructive/5", iconClass: "text-destructive" },
    { label: "Expiring ≤ 30 days", value: String(stats.expiring), icon: CalendarClock, accent: "from-amber-500/15 to-amber-500/5", iconClass: "text-amber-600" },
    { label: "Today's sales", value: formatPKR(stats.todayRevenue), icon: Receipt, accent: "from-sky-500/15 to-sky-500/5", iconClass: "text-sky-600" },
    { label: "This month sales", value: formatPKR(stats.monthRevenue), icon: TrendingUp, accent: "from-emerald-500/15 to-emerald-500/5", iconClass: "text-emerald-600" },
    { label: "Pending supplier dues", value: formatPKR(stats.pendingDues), icon: BadgeDollarSign, accent: "from-rose-500/15 to-rose-500/5", iconClass: "text-rose-600" },
  ];

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Pharmacy Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">Sales, inventory health, alerts and supplier dues. Amounts in ₨ PKR.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/billing"><Button><Receipt className="mr-2 h-4 w-4" /> New invoice</Button></Link>
            <Link to="/medicines"><Button variant="outline"><Plus className="mr-2 h-4 w-4" />Add medicine</Button></Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-xl border bg-gradient-to-br ${c.accent} p-5 shadow-sm transition hover:shadow-md`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">{c.label}</span>
              <c.icon className={`h-5 w-5 ${c.iconClass}`} />
            </div>
            <div className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 lg:col-span-2">
          <div className="mb-3">
            <h2 className="text-lg font-semibold">Last 7 days revenue</h2>
            <p className="text-xs text-muted-foreground">Daily totals (₨)</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Period summary</h2>
          <div className="mt-3 space-y-3 text-sm">
            <SummaryRow label="Today profit" value={formatPKR(stats.todayProfit)} />
            <SummaryRow label="Week revenue" value={formatPKR(stats.weekRevenue)} />
            <SummaryRow label="Week profit" value={formatPKR(stats.weekProfit)} />
            <SummaryRow label="Month profit" value={formatPKR(stats.monthProfit)} />
            <SummaryRow label="Inventory value" value={formatPKR(stats.inventoryValue)} />
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-3 text-lg font-semibold">Best-selling medicines (last 30 days)</h2>
        {stats.bestSellers.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No sales recorded yet.</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.bestSellers}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="revenue" radius={[6, 6, 0, 0]} fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AlertCard title="Low stock alerts" icon={AlertTriangle} tone="destructive">
          {stats.lowList.slice(0, 8).map((m) => (
            <li key={m.id} className="flex items-center justify-between border-b py-2 last:border-0">
              <span className="font-medium">{m.name}</span>
              <Badge variant="destructive">{m.stock} left</Badge>
            </li>
          ))}
          {stats.lowList.length === 0 && !loading && <p className="py-6 text-center text-sm text-muted-foreground">All stocks healthy.</p>}
        </AlertCard>
        <AlertCard title="Expiry alerts" icon={CalendarClock} tone="amber">
          {stats.expiryList.slice(0, 8).map((m) => {
            const d = new Date(m.expiry_date);
            const isExpired = d.getTime() < Date.now();
            return (
              <li key={m.id} className="flex items-center justify-between border-b py-2 last:border-0">
                <span className="font-medium">{m.name}</span>
                <Badge variant={isExpired ? "destructive" : "secondary"}>{isExpired ? "Expired" : "Expires"} {d.toLocaleDateString("en-PK")}</Badge>
              </li>
            );
          })}
          {stats.expiryList.length === 0 && !loading && <p className="py-6 text-center text-sm text-muted-foreground">Nothing expiring soon.</p>}
        </AlertCard>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between border-b pb-2 last:border-0"><span className="text-muted-foreground">{label}</span><span className="font-semibold">{value}</span></div>;
}

function AlertCard({ title, icon: Icon, tone, children }: { title: string; icon: React.ComponentType<{ className?: string }>; tone: "destructive" | "amber"; children: React.ReactNode }) {
  const toneClass = tone === "destructive" ? "text-destructive" : "text-amber-600";
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2"><Icon className={`h-5 w-5 ${toneClass}`} /><h2 className="text-lg font-semibold">{title}</h2></div>
      <ul className="text-sm">{children}</ul>
    </div>
  );
}
