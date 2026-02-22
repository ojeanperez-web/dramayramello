import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, LogIn } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const navLinks = [
  { label: "Sobre", href: "#sobre" },
  { label: "Programas", href: "#programas" },
  { label: "Como funciona", href: "#como-funciona" },
  { label: "Dúvidas", href: "#duvidas" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border/50">
      <div className="container mx-auto flex items-center justify-between h-16 px-4 lg:px-8">
        <a href="#" className="font-serif text-xl font-semibold text-foreground tracking-tight">
          Dra. Mayra Mello
        </a>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {l.label}
            </a>
          ))}
          <Link to="/login">
            <Button variant="ghost" size="sm" className="rounded-full px-4 gap-2">
              <LogIn className="w-4 h-4" /> Entrar
            </Button>
          </Link>
          <Link to="/cadastro">
            <Button size="sm" className="rounded-full px-6">
              Agendar consulta
            </Button>
          </Link>
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden text-foreground" onClick={() => setOpen(!open)}>
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-background border-b border-border px-4 pb-4 space-y-3">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="block text-sm font-medium text-muted-foreground hover:text-foreground"
              onClick={() => setOpen(false)}
            >
              {l.label}
            </a>
          ))}
          <Link to="/login" onClick={() => setOpen(false)}>
            <Button variant="ghost" size="sm" className="rounded-full w-full gap-2">
              <LogIn className="w-4 h-4" /> Entrar
            </Button>
          </Link>
          <Link to="/cadastro" onClick={() => setOpen(false)}>
            <Button size="sm" className="rounded-full w-full">
              Agendar consulta
            </Button>
          </Link>
        </div>
      )}
    </nav>
  );
}
