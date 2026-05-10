import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Package, AlertTriangle, CalendarClock, Wallet, Plus, Boxes, ShieldAlert,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPKR } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard")({ component: Dashboard });

type Med = {
  id: string;
  name: string;
  expiry_date: string;
  cost_price: number;
  selling_price: number;
  stock: number;
};

const MS_DAY = 86400000;

function Dashboard() {
  const [meds, setMeds] = useState<Med[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("medicines")
        .select("id,name,expiry_date,cost_price,selling_price,stock");
      setMeds((data as Med[]) ?? []);
      setLoading(false);
    })();
  }, []);

  const { total, lowStock, expiring, expired, inventoryValue, potentialRevenue, lowList, expiryList, topStock } = useMemo(() => {
    const now = Date.now();
    const in30 = now + 30 * MS_DAY;
    const lowList = meds.filter((m) => m.stock < 10).sort((a, b) => a.stock - b.stock);
    const expiryList = meds
      .filter((m) => new Date(m.expiry_date).getTime() <= in30)
      .sort((a, b) => +new Date(a.expiry_date) - +new Date(b.expiry_date));
    const expired = meds.filter((m) => new Date(m.expiry_date).getTime() < now).length;
    const inventoryValue = meds.reduce((s, m) => s + Number(m.cost_price) * m.stock, 0);
    const potentialRevenue = meds.reduce((s, m) => s + Number(m.selling_price) * m.stock, 0);
    const topStock = [...meds].sort((a, b) => b.stock - a.stock).slice(0, 7);
    return {
      total: meds.length,
      lowStock: lowList.length,
      expiring: expiryList.length - expired,
      expired,
      inventoryValue,
      potentialRevenue,
      lowList,
      expiryList,
      topStock,
    };
  }, [meds]);

  const cards = [
    { label: "Total medicines", value: String(total), icon: Package, accent: "from-primary/15 to-primary/5", iconClass: "text-primary" },
    { label: "Low stock (<10)", value: String(lowStock), icon: AlertTriangle, accent: "from-destructive/15 to-destructive/5", iconClass: "text-destructive" },
    { label: "Expiring ≤ 30 days", value: String(expiring), icon: CalendarClock, accent: "from-amber-500/15 to-amber-500/5", iconClass: "text-amber-600" },
    { label: "Expired", value: String(expired), icon: ShieldAlert, accent: "from-rose-500/15 to-rose-500/5", iconClass: "text-rose-600" },
    { label: "Inventory value (cost)", value: formatPKR(inventoryValue), icon: Boxes, accent: "from-emerald-500/15 to-emerald-500/5", iconClass: "text-emerald-600" },
    { label: "Potential revenue", value: formatPKR(potentialRevenue), icon: Wallet, accent: "from-sky-500/15 to-sky-500/5", iconClass: "text-sky-600" },
  ];

  return (
    <div className="space-y-8">
      {/* Hero header */}
      <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Pharmacy Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Real-time inventory health, expiry & low-stock alerts. All amounts in Pakistani Rupees (₨).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/medicines"><Button><Plus className="mr-2 h-4 w-4" /> Add medicine</Button></Link>
            <Link to="/medicines"><Button variant="outline">Manage inventory</Button></Link>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div
            key={c.label}
            className={`rounded-xl border bg-gradient-to-br ${c.accent} p-5 shadow-sm transition hover:shadow-md`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">{c.label}</span>
              <c.icon className={`h-5 w-5 ${c.iconClass}`} />
            </div>
            <div className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">{c.value}</div>
          </div>
        ))}
      </div>

      {/* Alerts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <AlertCard
          title="Low stock alerts"
          icon={AlertTriangle}
          tone="destructive"
          empty="All medicines are well stocked."
        >
          {lowList.slice(0, 8).map((m) => (
            <li key={m.id} className="flex items-center justify-between border-b py-2 last:border-0">
              <span className="font-medium">{m.name}</span>
              <Badge variant="destructive">{m.stock} left</Badge>
            </li>
          ))}
          {lowList.length === 0 && !loading && (
            <p className="py-6 text-center text-sm text-muted-foreground">All medicines are well stocked.</p>
          )}
        </AlertCard>

        <AlertCard
          title="Expiry alerts"
          icon={CalendarClock}
          tone="amber"
          empty="Nothing expiring soon."
        >
          {expiryList.slice(0, 8).map((m) => {
            const d = new Date(m.expiry_date);
            const isExpired = d.getTime() < Date.now();
            return (
              <li key={m.id} className="flex items-center justify-between border-b py-2 last:border-0">
                <span className="font-medium">{m.name}</span>
                <Badge variant={isExpired ? "destructive" : "secondary"}>
                  {isExpired ? "Expired" : "Expires"} {d.toLocaleDateString("en-PK")}
                </Badge>
              </li>
            );
          })}
          {expiryList.length === 0 && !loading && (
            <p className="py-6 text-center text-sm text-muted-foreground">Nothing expiring soon.</p>
          )}
        </AlertCard>
      </div>

      {/* Stock chart */}
      <div className="rounded-xl border bg-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Top medicines by stock</h2>
            <p className="text-xs text-muted-foreground">Quantities currently on hand</p>
          </div>
        </div>
        {topStock.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Add medicines to see analytics here.
          </p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topStock} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-15} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                />
                <Bar dataKey="stock" radius={[6, 6, 0, 0]}>
                  {topStock.map((m) => (
                    <Cell
                      key={m.id}
                      fill={m.stock < 10 ? "hsl(var(--destructive))" : "hsl(var(--primary))"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

function AlertCard({
  title, icon: Icon, tone, children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "destructive" | "amber";
  empty: string;
  children: React.ReactNode;
}) {
  const toneClass = tone === "destructive" ? "text-destructive" : "text-amber-600";
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Icon className={`h-5 w-5 ${toneClass}`} />
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <ul className="text-sm">{children}</ul>
    </div>
  );
}
