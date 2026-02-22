import { motion } from "framer-motion";

export function Manifesto() {
  return (
    <section className="py-24 bg-accent/40">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.blockquote
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center"
        >
          <span className="text-6xl font-serif text-primary/30 leading-none">"</span>
          <p className="text-2xl md:text-3xl font-serif italic text-foreground leading-relaxed -mt-6">
            Cuidar é uma arte. E como toda arte, exige presença, escuta, sensibilidade
            e a coragem de olhar para o ser humano como um todo — corpo, mente, história e afetos.
          </p>
          <footer className="mt-8">
            <p className="text-sm font-medium text-primary">Dra. Mayra Mello</p>
            <p className="text-xs text-muted-foreground">Médica de Família e Comunidade</p>
          </footer>
        </motion.blockquote>
      </div>
    </section>
  );
}
