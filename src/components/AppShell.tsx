import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { Pill, LayoutDashboard, Package, LogOut, Truck, Users, Receipt, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export function AppShell() {
  const navigate = useNavigate();
  const { user, roles, signOut } = useAuth();

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-60 border-r bg-card p-4 md:flex md:flex-col">
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground"><Pill className="h-5 w-5" /></div>
          <span className="text-lg font-semibold">MediCare</span>
        </div>
        <nav className="mt-6 flex flex-col gap-1">
          <NavLink to="/dashboard" icon={LayoutDashboard} label="Dashboard" />
          <NavLink to="/medicines" icon={Package} label="Medicines" />
          <NavLink to="/billing" icon={Receipt} label="Billing" />
          <NavLink to="/customers" icon={Users} label="Customers" />
          <NavLink to="/suppliers" icon={Truck} label="Suppliers" />
          <NavLink to="/reports" icon={BarChart3} label="Reports" />
        </nav>
        <div className="mt-auto rounded-lg border bg-secondary p-3 text-xs">
          <div className="font-medium text-secondary-foreground">{user?.email}</div>
          <div className="mt-1 text-muted-foreground">Roles: {roles.join(", ") || "none"}</div>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full"
            onClick={async () => { await signOut(); navigate({ to: "/login" }); }}
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </aside>
      <main className="flex-1">
        <header className="flex items-center justify-between border-b bg-card px-6 py-4 md:hidden">
          <div className="flex items-center gap-2">
            <Pill className="h-5 w-5 text-primary" />
            <span className="font-semibold">MediCare</span>
          </div>
          <Button variant="ghost" size="sm" onClick={async () => { await signOut(); navigate({ to: "/login" }); }}>
            <LogOut className="h-4 w-4" />
          </Button>
        </header>
        <div className="mx-auto max-w-6xl px-6 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function NavLink({ to, icon: Icon, label }: { to: string; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <Link
      to={to as any}
      className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
      activeProps={{ className: "bg-secondary text-primary font-medium" }}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );
}
