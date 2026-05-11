import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatPKR } from "@/lib/format";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";

export const Route = createFileRoute("/_authenticated/reports")({ component: ReportsPage });

type Sale = {
  id: string; invoice_no: number; created_at: string; sale_date: string;
  daily_customer_no: number | null; customer_name: string | null;
  total: number; profit: number; payment_method: string;
};
type Item = { medicine_name: string; quantity: number; unit_price: number; line_total: number };

function isoDate(d: Date) { return d.toISOString().slice(0, 10); }

function ReportsPage() {
  const today = isoDate(new Date());
  const [date, setDate] = useState(today);
  const [allSales, setAllSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [openSale, setOpenSale] = useState<Sale | null>(null);
  const [openItems, setOpenItems] = useState<Item[]>([]);

  async function load() {
    setLoading(true);
    // Pull last 60 days for weekly/monthly aggregation
    const from = new Date(); from.setDate(from.getDate() - 60);
    const { data } = await supabase
      .from("sales")
      .select("id,invoice_no,created_at,sale_date,daily_customer_no,customer_name,total,profit,payment_method")
      .gte("sale_date", isoDate(from))
      .order("sale_date", { ascending: false })
      .order("daily_customer_no", { ascending: true });
    setAllSales((data as Sale[]) ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const daySales = useMemo(() => allSales.filter((s) => s.sale_date === date), [allSales, date]);

  const stats = useMemo(() => {
    const now = new Date();
    const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 6);
    const monthAgo = new Date(now); monthAgo.setDate(now.getDate() - 29);
    const dStr = isoDate(now);
    const wStr = isoDate(weekAgo);
    const mStr = isoDate(monthAgo);

    const dayRows = allSales.filter((s) => s.sale_date === dStr);
    const weekRows = allSales.filter((s) => s.sale_date >= wStr);
    const monthRows = allSales.filter((s) => s.sale_date >= mStr);

    const sum = (rs: Sale[]) => rs.reduce((a, b) => a + Number(b.total), 0);
    return {
      dayCount: dayRows.length, dayTotal: sum(dayRows),
      weekCount: weekRows.length, weekTotal: sum(weekRows),
      monthCount: monthRows.length, monthTotal: sum(monthRows),
    };
  }, [allSales]);

  const dailyChart = useMemo(() => {
    const map = new Map<string, { date: string; customers: number; sales: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = isoDate(d);
      map.set(k, { date: k.slice(5), customers: 0, sales: 0 });
    }
    for (const s of allSales) {
      const r = map.get(s.sale_date.slice(0, 10));
      if (r) { r.customers += 1; r.sales += Number(s.total); }
    }
    return [...map.values()];
  }, [allSales]);

  async function viewSale(s: Sale) {
    setOpenSale(s);
    const { data } = await supabase.from("sale_items").select("medicine_name,quantity,unit_price,line_total").eq("sale_id", s.id);
    setOpenItems((data as Item[]) ?? []);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="text-sm text-muted-foreground">Daily / weekly / monthly customer count and sales totals.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Today" count={stats.dayCount} total={stats.dayTotal} />
        <StatCard title="Last 7 days" count={stats.weekCount} total={stats.weekTotal} />
        <StatCard title="Last 30 days" count={stats.monthCount} total={stats.monthTotal} />
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-3 text-lg font-semibold">Last 14 days</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyChart}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis yAxisId="l" />
              <YAxis yAxisId="r" orientation="right" />
              <Tooltip formatter={(v: any, n) => n === "sales" ? formatPKR(v) : v} />
              <Bar yAxisId="l" dataKey="customers" fill="hsl(var(--primary))" name="Customers" />
              <Bar yAxisId="r" dataKey="sales" fill="hsl(var(--accent))" name="Sales" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Customers on selected day</h2>
            <p className="text-xs text-muted-foreground">Each customer is identified by daily customer number.</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Date</Label>
            <Input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer #</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></TableCell></TableRow>
            ) : daySales.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No sales on this day.</TableCell></TableRow>
            ) : daySales.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">Customer {s.daily_customer_no ?? "—"}</TableCell>
                <TableCell>#{s.invoice_no}</TableCell>
                <TableCell>{new Date(s.created_at).toLocaleTimeString()}</TableCell>
                <TableCell className="text-muted-foreground">{s.customer_name || "—"}</TableCell>
                <TableCell className="capitalize">{s.payment_method}</TableCell>
                <TableCell className="text-right">{formatPKR(s.total)}</TableCell>
                <TableCell className="text-right"><Button size="sm" variant="ghost" onClick={() => viewSale(s)}>View</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!openSale} onOpenChange={(v) => !v && setOpenSale(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Customer {openSale?.daily_customer_no} — Invoice #{openSale?.invoice_no}</DialogTitle>
          </DialogHeader>
          {openSale && (
            <div id="invoice-print" className="space-y-3 text-sm">
              <div className="text-xs text-muted-foreground">{new Date(openSale.created_at).toLocaleString()}</div>
              <table className="w-full text-xs">
                <thead><tr className="border-b"><th className="text-left py-1">Item</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {openItems.map((l, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-1">{l.medicine_name}</td>
                      <td className="text-right">{l.quantity}</td>
                      <td className="text-right">{formatPKR(l.unit_price)}</td>
                      <td className="text-right">{formatPKR(l.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t pt-2 text-right font-semibold">Total: {formatPKR(openSale.total)}</div>
            </div>
          )}
          <Button className="w-full" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ title, count, total }: { title: string; count: number; total: number }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="text-sm text-muted-foreground">{title}</div>
      <div className="mt-2 flex items-baseline justify-between">
        <div><div className="text-3xl font-semibold">{count}</div><div className="text-xs text-muted-foreground">customers</div></div>
        <div className="text-right"><div className="text-xl font-semibold">{formatPKR(total)}</div><div className="text-xs text-muted-foreground">sales</div></div>
      </div>
    </div>
  );
}
