import { Instagram, Mail, Phone, MapPin, Heart } from "lucide-react";

const links = [
  { label: "Sobre", href: "#sobre" },
  { label: "Programas", href: "#programas" },
  { label: "Como funciona", href: "#como-funciona" },
  { label: "Contato", href: "#contato" },
];

export function Footer() {
  return (
    <footer className="bg-foreground text-background">
      <div className="container mx-auto px-4 lg:px-8">
        {/* Main content */}
        <div className="py-16 flex flex-col items-center text-center gap-10">
          {/* Brand */}
          <div>
            <h3 className="font-serif text-2xl font-semibold">Dra. Mayra Mello</h3>
            <p className="text-sm text-background/50 mt-1">Medicina de Família e Comunidade</p>
            <p className="text-xs text-background/50 mt-1">CRMSP 147045 · RQE 55908</p>
          </div>

          {/* Nav links */}
          <nav className="flex flex-wrap justify-center gap-6">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-sm text-background/60 hover:text-background transition-colors"
              >
                {l.label}
              </a>
            ))}
          </nav>

          {/* Contact info */}
          <div className="flex flex-wrap justify-center gap-8 text-sm text-background/60">
            <a
              href="mailto:estouaqui@mayramello.com"
              className="flex items-center gap-2 hover:text-background transition-colors"
            >
              <Mail className="w-4 h-4" />
              estouaqui@mayramello.com
            </a>
            <a
              href="https://wa.me/5519999959730"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-background transition-colors"
            >
              <Phone className="w-4 h-4" />
              (19) 99995-9730
            </a>
            <span className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Americana · Santa Bárbara d'Oeste · Campinas
            </span>
          </div>

          {/* Social */}
          <div className="flex gap-4">
            <a
              href="https://instagram.com/dramayramello"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center w-10 h-10 rounded-full border border-background/20 text-background/60 hover:text-background hover:border-background/50 transition-colors"
              aria-label="Instagram"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="mailto:estouaqui@mayramello.com"
              className="flex items-center justify-center w-10 h-10 rounded-full border border-background/20 text-background/60 hover:text-background hover:border-background/50 transition-colors"
              aria-label="E-mail"
            >
              <Mail className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-background/10 py-6 text-center">
          <p className="text-xs text-background/40 flex items-center justify-center gap-1 flex-wrap">
            © 2026 Dra. Mayra Mello · Desenvolvido com inteligência e{" "}
            <Heart className="w-3 h-3 text-primary inline" /> por{" "}
            <a
              href="https://jpcria.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-background/70 transition-colors"
            >
              jpcrIA
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
