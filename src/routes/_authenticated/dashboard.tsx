import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Package, AlertTriangle, CalendarClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({ component: Dashboard });

function Dashboard() {
  const [stats, setStats] = useState({ total: 0, low: 0, expiring: 0 });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("medicines").select("stock,expiry_date");
      if (!data) return;
      const now = new Date();
      const in30 = new Date(); in30.setDate(in30.getDate() + 30);
      setStats({
        total: data.length,
        low: data.filter((m) => m.stock < 10).length,
        expiring: data.filter((m) => {
          const d = new Date(m.expiry_date);
          return d >= now && d <= in30;
        }).length,
      });
    })();
  }, []);

  const cards = [
    { label: "Total medicines", value: stats.total, icon: Package, tone: "text-primary" },
    { label: "Low stock (<10)", value: stats.low, icon: AlertTriangle, tone: "text-destructive" },
    { label: "Expiring in 30 days", value: stats.expiring, icon: CalendarClock, tone: "text-accent" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of your pharmacy.</p>
        </div>
        <Link to="/medicines"><Button>Manage medicines</Button></Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border bg-card p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{c.label}</span>
              <c.icon className={`h-5 w-5 ${c.tone}`} />
            </div>
            <div className="mt-3 text-3xl font-semibold">{c.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
