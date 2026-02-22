import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { LayoutDashboard, CalendarPlus, FileText, Clock, LogOut, Menu, X, ClipboardList, Lock, Bot } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

const baseNavItems = [
  { to: "/paciente/dashboard", icon: LayoutDashboard, label: "Dashboard", gated: false },
  { to: "/paciente/anamnese", icon: ClipboardList, label: "Anamnese", gated: false },
  { to: "/paciente/agendamento", icon: CalendarPlus, label: "Agendar", gated: true },
  { to: "/paciente/exames", icon: FileText, label: "Exames", gated: true },
  { to: "/paciente/historico", icon: Clock, label: "Histórico", gated: true },
  { to: "/paciente/amelia", icon: Bot, label: "Amélia", gated: true },
];

export default function PacienteLayout() {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anamnesisCompleted, setAnamnesisCompleted] = useState<boolean | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("patients")
      .select("anamnesis_completed")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        setAnamnesisCompleted(data?.anamnesis_completed ?? false);
      });
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  const renderNavItem = (item: typeof baseNavItems[0], mobile = false) => {
    const disabled = item.gated && !anamnesisCompleted;

    if (disabled) {
      return (
        <div
          key={item.to}
          className={cn(
            "flex items-center gap-3 rounded-lg opacity-40 cursor-not-allowed",
            mobile ? "px-4 py-3 text-base" : "px-3 py-2.5 text-sm",
            "text-muted-foreground"
          )}
        >
          <item.icon className={mobile ? "w-5 h-5" : "w-4 h-4"} />
          {item.label}
          <Lock className="w-3 h-3 ml-auto" />
        </div>
      );
    }

    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={mobile ? () => setMobileOpen(false) : undefined}
        className={({ isActive }) =>
          cn(
            "flex items-center gap-3 rounded-lg transition-colors",
            mobile ? "px-4 py-3 text-base" : "px-3 py-2.5 text-sm",
            isActive
              ? "bg-primary/10 text-primary font-medium"
              : "text-muted-foreground hover:text-foreground hover:bg-accent"
          )
        }
      >
        <item.icon className={mobile ? "w-5 h-5" : "w-4 h-4"} />
        {item.label}
      </NavLink>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card/80 backdrop-blur-sm">
        <div className="p-6 border-b border-border">
          <h1 className="font-serif text-lg font-semibold text-primary">Dra. Mayra Mello</h1>
          <p className="text-xs text-muted-foreground mt-1">Área do Paciente</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {baseNavItems.map((item) => renderNavItem(item))}
        </nav>
        <div className="p-4 border-t border-border">
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent w-full transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <h1 className="font-serif text-lg font-semibold text-primary">Dra. Mayra Mello</h1>
        <button onClick={() => setMobileOpen(!mobileOpen)} className="text-foreground">
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-background/95 backdrop-blur pt-16">
          <nav className="p-4 space-y-1">
            {baseNavItems.map((item) => renderNavItem(item, true))}
            <button
              onClick={handleSignOut}
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-base text-muted-foreground w-full mt-4"
            >
              <LogOut className="w-5 h-5" />
              Sair
            </button>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 md:ml-0 mt-14 md:mt-0 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
