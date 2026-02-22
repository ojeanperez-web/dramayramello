import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Essencial",
    price: "1.260",
    period: "/trimestre",
    description: "Para quem busca acompanhamento contínuo com consultas regulares.",
    features: [
      "3 consultas por trimestre",
      "Acesso à plataforma digital",
      "Análise de exames",
      "Orientações por mensagem",
    ],
    highlight: false,
  },
  {
    name: "Completo",
    price: "1.500",
    period: "/trimestre",
    description: "O plano mais procurado. Cuidado ampliado com acompanhamento próximo.",
    features: [
      "4 consultas por trimestre",
      "Acesso à plataforma digital",
      "Análise prioritária de exames",
      "Sessão de arteterapia",
      "Suporte ampliado por mensagem",
    ],
    highlight: true,
  },
  {
    name: "Premium",
    price: "1.680",
    period: "/trimestre",
    description: "Cuidado completo e personalizado para quem quer o melhor acompanhamento.",
    features: [
      "5 consultas por trimestre",
      "Acesso total à plataforma",
      "Análise prioritária de exames",
      "2 sessões de arteterapia",
      "Suporte prioritário 24h",
      "Plano de saúde personalizado",
    ],
    highlight: false,
  },
];

export function Programs() {
  return (
    <section id="programas" className="py-24">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-sm font-medium text-secondary tracking-widest uppercase">
            Programas
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">
            Escolha o cuidado ideal para você
          </h2>
          <p className="text-muted-foreground mt-4 max-w-2xl mx-auto">
            Programas trimestrais pensados para oferecer acompanhamento contínuo e personalizado.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className={`relative rounded-2xl p-6 border transition-all ${
                plan.highlight
                  ? "bg-primary text-primary-foreground border-primary shadow-xl scale-105"
                  : "bg-card border-border hover:border-primary/30 hover:shadow-lg"
              }`}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-secondary text-secondary-foreground text-xs font-medium px-3 py-1 rounded-full">
                  Mais popular
                </span>
              )}
              <h3 className="font-serif text-xl font-semibold mb-1">{plan.name}</h3>
              <p className={`text-sm mb-4 ${plan.highlight ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                {plan.description}
              </p>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-sm">R$</span>
                <span className="text-4xl font-serif font-bold">{plan.price}</span>
                <span className={`text-sm ${plan.highlight ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {plan.period}
                </span>
              </div>
              <ul className="space-y-3 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check className={`w-4 h-4 shrink-0 ${plan.highlight ? "text-primary-foreground" : "text-primary"}`} />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                className={`w-full rounded-full ${
                  plan.highlight
                    ? "bg-primary-foreground text-primary hover:bg-primary-foreground/90"
                    : ""
                }`}
                variant={plan.highlight ? "default" : "outline"}
              >
                Escolher {plan.name}
              </Button>
            </motion.div>
          ))}
        </div>

        {/* Família Integral */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 max-w-3xl mx-auto bg-card rounded-2xl border border-border p-8 text-center"
        >
          <h3 className="font-serif text-2xl font-semibold text-foreground mb-2">
            Família Integral
          </h3>
          <p className="text-muted-foreground mb-4">
            Programa especial para famílias. Condições diferenciadas para 2 ou mais membros da mesma família.
          </p>
          <Button variant="outline" className="rounded-full">
            Saiba mais sobre o programa familiar
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
