import { Instagram, Mail, Phone } from "lucide-react";

const links = [
  { label: "Sobre", href: "#sobre" },
  { label: "Programas", href: "#programas" },
  { label: "Como funciona", href: "#como-funciona" },
  { label: "Dúvidas", href: "#duvidas" },
];

export function Footer() {
  return (
    <footer className="bg-foreground text-background py-16">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="grid md:grid-cols-3 gap-12">
          {/* Brand */}
          <div>
            <h3 className="font-serif text-xl font-semibold mb-3">Dra. Mayra Mello</h3>
            <p className="text-sm text-background/60 leading-relaxed">
              Medicina de Família e Comunidade. Cuidar é uma arte.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider mb-4 text-background/80">
              Navegação
            </h4>
            <ul className="space-y-2">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="text-sm text-background/60 hover:text-background transition-colors">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider mb-4 text-background/80">
              Contato
            </h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-sm text-background/60">
                <Instagram className="w-4 h-4" />
                @dra.mayramello
              </li>
              <li className="flex items-center gap-2 text-sm text-background/60">
                <Mail className="w-4 h-4" />
                contato@dramayramello.com.br
              </li>
              <li className="flex items-center gap-2 text-sm text-background/60">
                <Phone className="w-4 h-4" />
                (11) 99999-0000
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-background/10 text-center">
          <p className="text-xs text-background/40">
            © {new Date().getFullYear()} Dra. Mayra Mello. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
