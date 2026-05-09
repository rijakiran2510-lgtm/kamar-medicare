import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Search, Loader2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/medicines")({ component: MedicinesPage });

type Medicine = {
  id: string;
  name: string;
  expiry_date: string;
  cost_price: number;
  selling_price: number;
  stock: number;
};

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  expiry_date: z.string().min(1, "Expiry date is required"),
  cost_price: z.coerce.number().min(0, "Must be ≥ 0"),
  selling_price: z.coerce.number().min(0, "Must be ≥ 0"),
  stock: z.coerce.number().int("Whole number").min(0, "Must be ≥ 0"),
});

function MedicinesPage() {
  const { isAdmin } = useAuth();
  const [items, setItems] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("medicines")
      .select("id,name,expiry_date,cost_price,selling_price,stock")
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) return toast.error(error.message);
    setItems(data ?? []);
  }

  useEffect(() => { load(); }, []);

  const filtered = items.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Medicines</h1>
          <p className="text-sm text-muted-foreground">Add and manage your medicine catalog.</p>
        </div>
        {isAdmin ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" />Add medicine</Button>
            </DialogTrigger>
            <AddMedicineDialog onSaved={() => { setOpen(false); load(); }} />
          </Dialog>
        ) : (
          <Badge variant="secondary">Read-only (staff role)</Badge>
        )}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search by name…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead className="text-right">Cost</TableHead>
              <TableHead className="text-right">Selling</TableHead>
              <TableHead className="text-right">Stock</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                <Loader2 className="mx-auto h-5 w-5 animate-spin" />
              </TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                No medicines yet.
              </TableCell></TableRow>
            ) : filtered.map((m) => {
              const expSoon = new Date(m.expiry_date) <= new Date(Date.now() + 30 * 86400000);
              const lowStock = m.stock < 10;
              return (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.name}</TableCell>
                  <TableCell>
                    <span className={expSoon ? "text-destructive" : ""}>
                      {new Date(m.expiry_date).toLocaleDateString()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">{Number(m.cost_price).toFixed(2)}</TableCell>
                  <TableCell className="text-right">{Number(m.selling_price).toFixed(2)}</TableCell>
                  <TableCell className="text-right">
                    <span className={lowStock ? "text-destructive font-medium" : ""}>{m.stock}</span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function AddMedicineDialog({ onSaved }: { onSaved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", expiry_date: "", cost_price: "", selling_price: "", stock: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const issue of parsed.error.issues) map[issue.path[0] as string] = issue.message;
      setErrors(map);
      return;
    }
    setErrors({});
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("medicines").insert({
      ...parsed.data,
      created_by: u.user?.id ?? null,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Medicine added");
    onSaved();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Add medicine</DialogTitle>
        <DialogDescription>All fields are required.</DialogDescription>
      </DialogHeader>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Medicine name" error={errors.name}>
          <Input required value={form.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Expiry date" error={errors.expiry_date}>
          <Input type="date" required value={form.expiry_date} onChange={(e) => set("expiry_date", e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Cost price" error={errors.cost_price}>
            <Input type="number" step="0.01" min="0" required value={form.cost_price} onChange={(e) => set("cost_price", e.target.value)} />
          </Field>
          <Field label="Selling price" error={errors.selling_price}>
            <Input type="number" step="0.01" min="0" required value={form.selling_price} onChange={(e) => set("selling_price", e.target.value)} />
          </Field>
        </div>
        <Field label="Stock" error={errors.stock}>
          <Input type="number" min="0" step="1" required value={form.stock} onChange={(e) => set("stock", e.target.value)} />
        </Field>
        <DialogFooter>
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save medicine"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label} <span className="text-destructive">*</span></Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
