import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Search, Loader2, Pencil, Trash2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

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

type FormValues = { name: string; expiry_date: string; cost_price: string; selling_price: string; stock: string };
const empty: FormValues = { name: "", expiry_date: "", cost_price: "", selling_price: "", stock: "" };

function MedicinesPage() {
  const [items, setItems] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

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

  async function handleDelete() {
    if (!deleteId) return;
    const { error } = await supabase.from("medicines").delete().eq("id", deleteId);
    setDeleteId(null);
    if (error) return toast.error(error.message);
    toast.success("Medicine deleted");
    load();
  }

  const filtered = items.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Medicines</h1>
          <p className="text-sm text-muted-foreground">Add, edit and remove medicines from your catalog.</p>
        </div>
        <Button onClick={() => { setEditing(null); setOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" />Add medicine
        </Button>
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
              <TableHead className="text-right">Cost (₨)</TableHead>
              <TableHead className="text-right">Selling (₨)</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                <Loader2 className="mx-auto h-5 w-5 animate-spin" />
              </TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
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
                  <TableCell className="text-right">{formatPKR(m.cost_price)}</TableCell>
                  <TableCell className="text-right">{formatPKR(m.selling_price)}</TableCell>
                  <TableCell className="text-right">
                    <span className={lowStock ? "text-destructive font-medium" : ""}>{m.stock}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { setEditing(m); setOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteId(m.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}>
        <MedicineDialog
          editing={editing}
          onSaved={() => { setOpen(false); setEditing(null); load(); }}
        />
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this medicine?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function MedicineDialog({ editing, onSaved }: { editing: Medicine | null; onSaved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<FormValues>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (editing) {
      setForm({
        name: editing.name,
        expiry_date: editing.expiry_date,
        cost_price: String(editing.cost_price),
        selling_price: String(editing.selling_price),
        stock: String(editing.stock),
      });
    } else {
      setForm(empty);
    }
    setErrors({});
  }, [editing]);

  function set<K extends keyof FormValues>(k: K, v: string) { setForm((f) => ({ ...f, [k]: v })); }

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

    if (editing) {
      const { error } = await supabase.from("medicines").update(parsed.data).eq("id", editing.id);
      setBusy(false);
      if (error) {
        if (error.code === "23505") return toast.error("A medicine with this name already exists.");
        return toast.error(error.message);
      }
      toast.success("Medicine updated");
      onSaved();
      return;
    }

    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("medicines").insert({ ...parsed.data, created_by: u.user?.id ?? null });
    setBusy(false);
    if (error) {
      if (error.code === "23505") return toast.error("A medicine with this name already exists.");
      return toast.error(error.message);
    }
    toast.success("Medicine added");
    onSaved();
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{editing ? "Edit medicine" : "Add medicine"}</DialogTitle>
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
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Update medicine" : "Save medicine"}</Button>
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
