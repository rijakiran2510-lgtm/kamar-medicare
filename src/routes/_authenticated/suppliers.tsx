import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2, Receipt } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/suppliers")({ component: SuppliersPage });

type Supplier = {
  id: string; name: string; contact_person: string | null; phone: string | null;
  email: string | null; address: string | null; notes: string | null;
};
type PO = {
  id: string; supplier_id: string | null; order_date: string;
  total_amount: number; amount_paid: number; payment_status: string; notes: string | null;
};

function SuppliersPage() {
  const [tab, setTab] = useState<"suppliers" | "orders">("suppliers");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Suppliers & Purchases</h1>
        <p className="text-sm text-muted-foreground">Manage suppliers, purchase orders and payment dues.</p>
      </div>
      <div className="inline-flex gap-1 rounded-lg border bg-card p-1">
        <Button size="sm" variant={tab === "suppliers" ? "default" : "ghost"} onClick={() => setTab("suppliers")}>Suppliers</Button>
        <Button size="sm" variant={tab === "orders" ? "default" : "ghost"} onClick={() => setTab("orders")}>Purchase orders</Button>
      </div>
      {tab === "suppliers" ? <SuppliersTab /> : <OrdersTab />}
    </div>
  );
}

const supSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  contact_person: z.string().trim().max(120).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  email: z.string().trim().email("Invalid email").max(120).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

function SuppliersTab() {
  const [items, setItems] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [delId, setDelId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.from("suppliers").select("*").order("created_at", { ascending: false });
    setLoading(false);
    if (error) return toast.error(error.message);
    setItems((data as Supplier[]) ?? []);
  }
  useEffect(() => { load(); }, []);

  async function onDelete() {
    if (!delId) return;
    const { error } = await supabase.from("suppliers").delete().eq("id", delId);
    setDelId(null);
    if (error) return toast.error(error.message);
    toast.success("Supplier deleted");
    load();
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="mr-2 h-4 w-4" />Add supplier</Button>
      </div>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></TableCell></TableRow>
            ) : items.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No suppliers yet.</TableCell></TableRow>
            ) : items.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>{s.contact_person || "—"}</TableCell>
                <TableCell>{s.phone || "—"}</TableCell>
                <TableCell>{s.email || "—"}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(s); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDelId(s.id)}><Trash2 className="h-4 w-4" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}>
        <SupplierDialog editing={editing} onSaved={() => { setOpen(false); setEditing(null); load(); }} />
      </Dialog>

      <AlertDialog open={!!delId} onOpenChange={(v) => !v && setDelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete supplier?</AlertDialogTitle>
            <AlertDialogDescription>Linked purchase orders will keep their record.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function SupplierDialog({ editing, onSaved }: { editing: Supplier | null; onSaved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "", contact_person: "", phone: "", email: "", address: "", notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setForm({
      name: editing?.name ?? "",
      contact_person: editing?.contact_person ?? "",
      phone: editing?.phone ?? "",
      email: editing?.email ?? "",
      address: editing?.address ?? "",
      notes: editing?.notes ?? "",
    });
    setErrors({});
  }, [editing]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = supSchema.safeParse(form);
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const i of parsed.error.issues) map[i.path[0] as string] = i.message;
      return setErrors(map);
    }
    setErrors({});
    setBusy(true);
    const payload = {
      name: parsed.data.name,
      contact_person: parsed.data.contact_person || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      address: parsed.data.address || null,
      notes: parsed.data.notes || null,
    };
    const { data: u } = await supabase.auth.getUser();
    const res = editing
      ? await supabase.from("suppliers").update(payload).eq("id", editing.id)
      : await supabase.from("suppliers").insert({ ...payload, created_by: u.user?.id ?? null });
    setBusy(false);
    if (res.error) return toast.error(res.error.message);
    toast.success(editing ? "Supplier updated" : "Supplier added");
    onSaved();
  }

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>{editing ? "Edit supplier" : "Add supplier"}</DialogTitle></DialogHeader>
      <form onSubmit={onSubmit} className="space-y-3">
        <FormField label="Name *" error={errors.name}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Contact person"><Input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} /></FormField>
          <FormField label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
        </div>
        <FormField label="Email" error={errors.email}><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
        <FormField label="Address"><Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></FormField>
        <FormField label="Notes"><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></FormField>
        <DialogFooter><Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Update" : "Save"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState<(PO & { supplier_name?: string })[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [delId, setDelId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const [poRes, sRes] = await Promise.all([
      supabase.from("purchase_orders").select("*").order("order_date", { ascending: false }),
      supabase.from("suppliers").select("id,name"),
    ]);
    setLoading(false);
    if (poRes.error) return toast.error(poRes.error.message);
    const sMap = new Map((sRes.data ?? []).map((s: any) => [s.id, s.name]));
    setOrders((poRes.data ?? []).map((o: any) => ({ ...o, supplier_name: sMap.get(o.supplier_id) })));
    setSuppliers((sRes.data as Supplier[]) ?? []);
  }
  useEffect(() => { load(); }, []);

  const totalDue = orders.reduce((s, o) => s + Math.max(Number(o.total_amount) - Number(o.amount_paid), 0), 0);
  const monthSpent = orders
    .filter((o) => new Date(o.order_date).getMonth() === new Date().getMonth() && new Date(o.order_date).getFullYear() === new Date().getFullYear())
    .reduce((s, o) => s + Number(o.total_amount), 0);

  async function onDelete() {
    if (!delId) return;
    const { error } = await supabase.from("purchase_orders").delete().eq("id", delId);
    setDelId(null);
    if (error) return toast.error(error.message);
    toast.success("Order deleted");
    load();
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Total orders" value={String(orders.length)} />
        <SummaryCard label="This month spent" value={formatPKR(monthSpent)} />
        <SummaryCard label="Pending dues" value={formatPKR(totalDue)} tone="destructive" />
      </div>
      <div className="flex justify-end">
        <Button onClick={() => setOpen(true)} disabled={suppliers.length === 0}>
          <Plus className="mr-2 h-4 w-4" />New purchase order
        </Button>
      </div>
      {suppliers.length === 0 && <p className="text-sm text-muted-foreground">Add a supplier first to create purchase orders.</p>}
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Paid</TableHead>
              <TableHead className="text-right">Due</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="py-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></TableCell></TableRow>
            ) : orders.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">No orders yet.</TableCell></TableRow>
            ) : orders.map((o) => {
              const due = Math.max(Number(o.total_amount) - Number(o.amount_paid), 0);
              return (
                <TableRow key={o.id}>
                  <TableCell>{new Date(o.order_date).toLocaleDateString()}</TableCell>
                  <TableCell>{o.supplier_name || "—"}</TableCell>
                  <TableCell className="text-right">{formatPKR(o.total_amount)}</TableCell>
                  <TableCell className="text-right">{formatPKR(o.amount_paid)}</TableCell>
                  <TableCell className="text-right">{formatPKR(due)}</TableCell>
                  <TableCell>
                    <Badge variant={o.payment_status === "paid" ? "default" : o.payment_status === "partial" ? "secondary" : "destructive"}>
                      {o.payment_status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDelId(o.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <NewOrderDialog suppliers={suppliers} onSaved={() => { setOpen(false); load(); }} />
      </Dialog>

      <AlertDialog open={!!delId} onOpenChange={(v) => !v && setDelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete order?</AlertDialogTitle></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function NewOrderDialog({ suppliers, onSaved }: { suppliers: Supplier[]; onSaved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    supplier_id: suppliers[0]?.id ?? "",
    order_date: new Date().toISOString().slice(0, 10),
    total_amount: "",
    amount_paid: "",
    notes: "",
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.supplier_id) return toast.error("Select a supplier");
    const total = Number(form.total_amount || 0);
    const paid = Number(form.amount_paid || 0);
    if (total < 0 || paid < 0) return toast.error("Amounts must be ≥ 0");
    const status = paid >= total && total > 0 ? "paid" : paid > 0 ? "partial" : "unpaid";
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("purchase_orders").insert({
      supplier_id: form.supplier_id,
      order_date: form.order_date,
      total_amount: total,
      amount_paid: paid,
      payment_status: status,
      notes: form.notes || null,
      created_by: u.user?.id ?? null,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Purchase order added");
    onSaved();
  }

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>New purchase order</DialogTitle></DialogHeader>
      <form onSubmit={onSubmit} className="space-y-3">
        <FormField label="Supplier *">
          <Select value={form.supplier_id} onValueChange={(v) => setForm({ ...form, supplier_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select supplier" /></SelectTrigger>
            <SelectContent>
              {suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Order date *"><Input type="date" required value={form.order_date} onChange={(e) => setForm({ ...form, order_date: e.target.value })} /></FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Total amount (₨)"><Input type="number" min="0" step="0.01" value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: e.target.value })} /></FormField>
          <FormField label="Amount paid (₨)"><Input type="number" min="0" step="0.01" value={form.amount_paid} onChange={(e) => setForm({ ...form, amount_paid: e.target.value })} /></FormField>
        </div>
        <FormField label="Notes"><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></FormField>
        <DialogFooter><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save order"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}

function SummaryCard({ label, value, tone }: { label: string; value: string; tone?: "destructive" }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Receipt className="h-4 w-4" />{label}
      </div>
      <div className={`mt-2 text-2xl font-semibold ${tone === "destructive" ? "text-destructive" : ""}`}>{value}</div>
    </div>
  );
}

function FormField({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
