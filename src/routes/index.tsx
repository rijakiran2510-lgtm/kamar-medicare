import { createFileRoute, Link } from "@tanstack/react-router";
import { Pill, ShieldCheck, BarChart3, Boxes } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "MediCare — Modern Pharmacy Management" },
      { name: "description", content: "Manage medicines, inventory, billing and prescriptions in one clean clinical workspace." },
    ],
  }),
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Pill className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold">MediCare</span>
          </div>
          <nav className="flex items-center gap-3">
            <Link to="/login"><Button variant="ghost">Sign in</Button></Link>
            <Link to="/signup"><Button>Get started</Button></Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-20">
        <section className="text-center">
          <span className="inline-flex items-center rounded-full border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            Pharmacy management, simplified
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight md:text-5xl">
            Run your pharmacy with <span className="text-primary">clinical precision</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            Inventory, medicines, prescriptions, billing and analytics — built for clean, fast, daily use.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link to="/signup"><Button size="lg">Create account</Button></Link>
            <Link to="/login"><Button size="lg" variant="outline">Sign in</Button></Link>
          </div>
        </section>

        <section className="mt-20 grid gap-6 md:grid-cols-3">
          {[
            { icon: Pill, title: "Medicine catalog", desc: "Add, search and manage medicines with expiry tracking." },
            { icon: Boxes, title: "Inventory", desc: "Stock levels, low-stock and expiry alerts." },
            { icon: BarChart3, title: "Reports", desc: "Sales, profit and stock insights at a glance." },
          ].map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10 text-accent">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </section>

        <section className="mt-20 rounded-2xl border bg-card p-8 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-3 text-2xl font-semibold">Secure by design</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
            Role-based access for admins and staff. Every record protected by row-level security.
          </p>
        </section>
      </main>
    </div>
  );
}
