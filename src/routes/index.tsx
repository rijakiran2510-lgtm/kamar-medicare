import { createFileRoute, Link } from "@tanstack/react-router";
import { Pill, ShieldCheck, BarChart3, Boxes, Stethoscope, HeartPulse, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Scene3D } from "@/components/Scene3D";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "MediCare — Modern Pharmacy Management" },
      { name: "description", content: "Run your pharmacy with clinical precision. Inventory, billing, prescriptions and analytics in one elegant workspace." },
    ],
  }),
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
              <Pill className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight">MediCare</span>
          </div>
          <nav className="flex items-center gap-2">
            <Link to="/login"><Button variant="ghost">Sign in</Button></Link>
            <Link to="/signup"><Button>Get started</Button></Link>
          </nav>
        </div>
      </header>

      {/* Hero with 3D scene */}
      <section className="relative overflow-hidden">
        {/* gradient background */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(1200px 600px at 80% -10%, color-mix(in oklab, var(--primary) 22%, transparent), transparent 60%), radial-gradient(900px 500px at 0% 30%, color-mix(in oklab, var(--accent) 18%, transparent), transparent 60%)",
          }}
        />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2 md:py-28">
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-secondary-foreground shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Pharmacy software, reimagined
            </span>
            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              Care moves faster with{" "}
              <span className="bg-gradient-to-r from-[oklch(0.62_0.13_165)] to-[oklch(0.65_0.13_230)] bg-clip-text text-transparent">
                MediCare
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-base text-muted-foreground md:text-lg">
              A clean clinical workspace for medicines, inventory, prescriptions and billing — designed for the people behind the counter.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup">
                <Button size="lg" className="group">
                  Start free
                  <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">Sign in</Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> HIPAA-grade security</div>
              <div className="flex items-center gap-2"><HeartPulse className="h-4 w-4 text-accent" /> Built for clinics & pharmacies</div>
            </div>
          </div>

          <div className="relative h-[420px] md:h-[520px]">
            <div
              aria-hidden
              className="absolute inset-6 rounded-[2rem] border bg-card/60 shadow-xl"
              style={{ boxShadow: "0 30px 80px -30px color-mix(in oklab, var(--primary) 35%, transparent)" }}
            />
            <Scene3D />
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-12 flex items-end justify-between gap-6">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Everything your pharmacy needs</h2>
            <p className="mt-2 max-w-xl text-muted-foreground">From the moment a medicine enters your inventory to the receipt in your customer's hand.</p>
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: Pill, title: "Medicine catalog", desc: "Add, search and manage medicines with batch and expiry tracking." },
            { icon: Boxes, title: "Smart inventory", desc: "Low-stock and expiry alerts so nothing slips through the cracks." },
            { icon: Stethoscope, title: "Prescriptions", desc: "Store and verify doctor prescriptions tied to patients." },
            { icon: BarChart3, title: "Sales reports", desc: "Daily revenue, top movers and profit at a glance." },
            { icon: ShieldCheck, title: "Roles & RLS", desc: "Admin and staff roles, secured by row-level policies." },
            { icon: HeartPulse, title: "Patient care", desc: "Customer profiles and history for personalised service." },
          ].map((f) => (
            <div
              key={f.title}
              className="group relative overflow-hidden rounded-2xl border bg-card p-6 transition-all hover:-translate-y-1 hover:shadow-lg"
            >
              <div
                aria-hidden
                className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity group-hover:opacity-100"
                style={{ background: "color-mix(in oklab, var(--primary) 30%, transparent)" }}
              />
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div
          className="relative overflow-hidden rounded-3xl border p-10 text-center md:p-16"
          style={{
            background:
              "linear-gradient(135deg, color-mix(in oklab, var(--primary) 18%, var(--card)), color-mix(in oklab, var(--accent) 16%, var(--card)))",
          }}
        >
          <ShieldCheck className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">Ready when you are</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Create an account and start managing your pharmacy in minutes. No card required.
          </p>
          <div className="mt-7 flex justify-center gap-3">
            <Link to="/signup"><Button size="lg">Create your account</Button></Link>
            <Link to="/login"><Button size="lg" variant="outline">Sign in</Button></Link>
          </div>
        </div>
      </section>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} MediCare</span>
          <span className="flex items-center gap-1.5"><Pill className="h-4 w-4 text-primary" /> Built for modern pharmacies</span>
        </div>
      </footer>
    </div>
  );
}
