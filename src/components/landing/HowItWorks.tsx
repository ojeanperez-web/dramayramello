import { motion } from "framer-motion";

const steps = [
  {
    number: "01",
    title: "Escolha seu programa",
    description: "Conheça os planos e escolha o que melhor se encaixa nas suas necessidades.",
  },
  {
    number: "02",
    title: "Agende sua consulta",
    description: "Marque online, escolhendo o dia e horário mais conveniente para você.",
  },
  {
    number: "03",
    title: "Consulta personalizada",
    description: "Atendimento humanizado, com tempo e escuta para cuidar de você por inteiro.",
  },
  {
    number: "04",
    title: "Acompanhamento contínuo",
    description: "Acesse seus exames, laudos e orientações pela plataforma a qualquer momento.",
  },
];

export function HowItWorks() {
  return (
    <section id="como-funciona" className="py-24 bg-accent/30">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-sm font-medium text-secondary tracking-widest uppercase">
            Passo a passo
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">
            Como funciona
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 max-w-5xl mx-auto">
          {steps.map((s, i) => (
            <motion.div
              key={s.number}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="text-center"
            >
              <span className="text-5xl font-serif font-bold text-primary/20">{s.number}</span>
              <h3 className="font-serif text-lg font-semibold text-foreground mt-2 mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
