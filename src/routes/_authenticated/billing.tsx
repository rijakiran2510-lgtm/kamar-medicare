import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Receipt, Printer, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/billing")({ component: BillingPage });

type Med = { id: string; name: string; cost_price: number; selling_price: number; stock: number };
type Customer = { id: string; name: string; phone: string | null };
type LineItem = { medicine_id: string; name: string; quantity: number; unit_cost: number; unit_price: number };
type RecentSale = {
  id: string; invoice_no: number; created_at: string; total: number; profit: number;
  customer_name: string | null; payment_method: string; daily_customer_no: number | null; sale_date: string;
};

function BillingPage() {
  const [meds, setMeds] = useState<Med[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [items, setItems] = useState<LineItem[]>([]);
  const [customerId, setCustomerId] = useState<string>("walk-in");
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [discount, setDiscount] = useState("0");
  const [taxPct, setTaxPct] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [pickMedId, setPickMedId] = useState<string>("");
  const [pickQty, setPickQty] = useState("1");
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<RecentSale[]>([]);
  const [printSale, setPrintSale] = useState<{ sale: RecentSale; items: LineItem[] } | null>(null);

  async function load() {
    const [m, c, s] = await Promise.all([
      supabase.from("medicines").select("id,name,cost_price,selling_price,stock").order("name"),
      supabase.from("customers").select("id,name,phone").order("name"),
      supabase.from("sales").select("id,invoice_no,created_at,total,profit,customer_name,payment_method,daily_customer_no,sale_date").order("created_at", { ascending: false }).limit(10),
    ]);
    setMeds((m.data as Med[]) ?? []);
    setCustomers((c.data as Customer[]) ?? []);
    setRecent((s.data as RecentSale[]) ?? []);
  }
  useEffect(() => { load(); }, []);

  function addLine() {
    const med = meds.find((x) => x.id === pickMedId);
    const qty = Number(pickQty);
    if (!med) return toast.error("Select a medicine");
    if (!qty || qty <= 0) return toast.error("Quantity must be > 0");
    if (qty > med.stock) return toast.error(`Only ${med.stock} in stock`);
    const existing = items.find((l) => l.medicine_id === med.id);
    if (existing) {
      if (existing.quantity + qty > med.stock) return toast.error(`Only ${med.stock} in stock`);
      setItems(items.map((l) => l.medicine_id === med.id ? { ...l, quantity: l.quantity + qty } : l));
    } else {
      setItems([...items, { medicine_id: med.id, name: med.name, quantity: qty, unit_cost: Number(med.cost_price), unit_price: Number(med.selling_price) }]);
    }
    setPickQty("1");
  }

  function removeLine(id: string) { setItems(items.filter((l) => l.medicine_id !== id)); }

  const { subtotal, taxAmt, total, profit } = useMemo(() => {
    const sub = items.reduce((s, l) => s + l.quantity * l.unit_price, 0);
    const disc = Math.max(Number(discount || 0), 0);
    const afterDisc = Math.max(sub - disc, 0);
    const t = afterDisc * (Math.max(Number(taxPct || 0), 0) / 100);
    const tot = afterDisc + t;
    const prof = items.reduce((s, l) => s + l.quantity * (l.unit_price - l.unit_cost), 0) - disc;
    return { subtotal: sub, taxAmt: t, total: tot, profit: prof };
  }, [items, discount, taxPct]);

  async function checkout() {
    if (items.length === 0) return toast.error("Add at least one item");
    setBusy(true);

    let cust: Customer | null = null;
    let cName: string | null = walkInName.trim() || null;
    let cPhone: string | null = walkInPhone.trim() || null;
    if (customerId !== "walk-in") {
      cust = customers.find((c) => c.id === customerId) ?? null;
      cName = cust?.name ?? cName;
      cPhone = cust?.phone ?? cPhone;
    }

    const { data: u } = await supabase.auth.getUser();
    const { data: sale, error: saleErr } = await supabase.from("sales").insert({
      customer_id: cust?.id ?? null,
      customer_name: cName,
      customer_phone: cPhone,
      subtotal,
      discount: Number(discount || 0),
      tax: taxAmt,
      total,
      profit,
      payment_method: paymentMethod,
      created_by: u.user?.id ?? null,
    }).select("id,invoice_no,created_at,total,profit,customer_name,payment_method,daily_customer_no,sale_date").single();

    if (saleErr || !sale) {
      setBusy(false);
      return toast.error(saleErr?.message ?? "Failed to create invoice");
    }

    const itemsPayload = items.map((l) => ({
      sale_id: sale.id,
      medicine_id: l.medicine_id,
      medicine_name: l.name,
      quantity: l.quantity,
      unit_cost: l.unit_cost,
      unit_price: l.unit_price,
      line_total: l.quantity * l.unit_price,
      line_profit: l.quantity * (l.unit_price - l.unit_cost),
    }));
    const { error: itErr } = await supabase.from("sale_items").insert(itemsPayload);
    setBusy(false);
    if (itErr) return toast.error(itErr.message);

    toast.success(`Invoice #${sale.invoice_no} — Customer #${(sale as RecentSale).daily_customer_no}`);
    setPrintSale({ sale: sale as RecentSale, items: [...items] });
    setItems([]); setDiscount("0"); setTaxPct("0"); setWalkInName(""); setWalkInPhone("");
    load();
  }

  async function openPrint(s: RecentSale) {
    const { data } = await supabase.from("sale_items").select("medicine_id,medicine_name,quantity,unit_cost,unit_price").eq("sale_id", s.id);
    const lines: LineItem[] = (data ?? []).map((r: any) => ({
      medicine_id: r.medicine_id ?? "", name: r.medicine_name, quantity: r.quantity,
      unit_cost: Number(r.unit_cost), unit_price: Number(r.unit_price),
    }));
    setPrintSale({ sale: s, items: lines });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Billing & Invoices</h1>
        <p className="text-sm text-muted-foreground">Create invoices, auto-update stock, print receipts.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold text-muted-foreground">Add items</h2>
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[200px]">
              <Label className="text-xs">Medicine</Label>
              <Select value={pickMedId} onValueChange={setPickMedId}>
                <SelectTrigger><SelectValue placeholder="Choose medicine" /></SelectTrigger>
                <SelectContent>
                  {meds.map((m) => (
                    <SelectItem key={m.id} value={m.id} disabled={m.stock <= 0}>
                      {m.name} — {formatPKR(m.selling_price)} ({m.stock} in stock)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-24">
              <Label className="text-xs">Qty</Label>
              <Input type="number" min="1" value={pickQty} onChange={(e) => setPickQty(e.target.value)} />
            </div>
            <Button type="button" onClick={addLine}><Plus className="mr-2 h-4 w-4" />Add</Button>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Unit (₨)</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">No items added.</TableCell></TableRow>
                ) : items.map((l) => (
                  <TableRow key={l.medicine_id}>
                    <TableCell className="font-medium">{l.name}</TableCell>
                    <TableCell className="text-right">{l.quantity}</TableCell>
                    <TableCell className="text-right">{formatPKR(l.unit_price)}</TableCell>
                    <TableCell className="text-right">{formatPKR(l.quantity * l.unit_price)}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => removeLine(l.medicine_id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold text-muted-foreground">Invoice</h2>
          <div className="space-y-2">
            <Label className="text-xs">Customer</Label>
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="walk-in">Walk-in customer</SelectItem>
                {customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}{c.phone ? ` — ${c.phone}` : ""}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {customerId === "walk-in" && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Name is optional. A daily customer number (Customer 1, 2, 3…) is assigned automatically.</p>
              <Input placeholder="Customer name (optional)" value={walkInName} onChange={(e) => setWalkInName(e.target.value)} />
              <Input placeholder="Phone (optional)" value={walkInPhone} onChange={(e) => setWalkInPhone(e.target.value)} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">Discount (₨)</Label><Input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
            <div><Label className="text-xs">Tax %</Label><Input type="number" min="0" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} /></div>
          </div>
          <div>
            <Label className="text-xs">Payment method</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="online">Online / Bank</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1 border-t pt-3 text-sm">
            <Row label="Subtotal" value={formatPKR(subtotal)} />
            <Row label="Discount" value={`- ${formatPKR(Number(discount || 0))}`} />
            <Row label="Tax" value={formatPKR(taxAmt)} />
            <Row label="Total" value={formatPKR(total)} bold />
            <Row label="Profit" value={formatPKR(profit)} muted />
          </div>
          <Button className="w-full" disabled={busy || items.length === 0} onClick={checkout}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Receipt className="mr-2 h-4 w-4" />}
            Generate invoice
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-3 text-lg font-semibold">Recent invoices</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Customer #</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Profit</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recent.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">No invoices yet.</TableCell></TableRow>
            ) : recent.map((s) => (
              <TableRow key={s.id}>
                <TableCell>#{s.invoice_no}</TableCell>
                <TableCell>{new Date(s.created_at).toLocaleString()}</TableCell>
                <TableCell className="font-medium">Customer {s.daily_customer_no ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground">{s.customer_name || "—"}</TableCell>
                <TableCell className="capitalize">{s.payment_method}</TableCell>
                <TableCell className="text-right">{formatPKR(s.total)}</TableCell>
                <TableCell className="text-right">{formatPKR(s.profit)}</TableCell>
                <TableCell className="text-right"><Button size="sm" variant="ghost" onClick={() => openPrint(s)}><Printer className="h-4 w-4" /></Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!printSale} onOpenChange={(v) => !v && setPrintSale(null)}>
        <DialogContent className="max-w-md print:shadow-none">
          <DialogHeader><DialogTitle>Invoice #{printSale?.sale.invoice_no}</DialogTitle></DialogHeader>
          {printSale && (
            <div id="invoice-print" className="space-y-3 text-sm">
              <div className="text-center">
                <div className="text-lg font-semibold">MediCare Pharmacy</div>
                <div className="text-xs text-muted-foreground">{new Date(printSale.sale.created_at).toLocaleString()}</div>
              </div>
              <div className="border-t pt-2">
                <div><span className="text-muted-foreground">Customer:</span> Customer {printSale.sale.daily_customer_no ?? "—"}{printSale.sale.customer_name ? ` (${printSale.sale.customer_name})` : ""}</div>
                <div><span className="text-muted-foreground">Date:</span> {printSale.sale.sale_date}</div>
                <div><span className="text-muted-foreground">Payment:</span> {printSale.sale.payment_method}</div>
              </div>
              <table className="w-full text-xs">
                <thead><tr className="border-b"><th className="text-left py-1">Item</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {printSale.items.map((l) => (
                    <tr key={l.medicine_id} className="border-b last:border-0">
                      <td className="py-1">{l.name}</td>
                      <td className="text-right">{l.quantity}</td>
                      <td className="text-right">{formatPKR(l.unit_price)}</td>
                      <td className="text-right">{formatPKR(l.quantity * l.unit_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t pt-2 text-right font-semibold">Total: {formatPKR(printSale.sale.total)}</div>
            </div>
          )}
          <Button className="w-full" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, value, bold, muted }: { label: string; value: string; bold?: boolean; muted?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${bold ? "text-base font-semibold" : ""} ${muted ? "text-muted-foreground" : ""}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  );
}
