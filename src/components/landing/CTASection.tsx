import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

export function CTASection() {
  return (
    <section className="py-24 bg-primary relative overflow-hidden">
      {/* Decorative circles */}
      <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-primary-foreground/5 -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-primary-foreground/5 translate-y-1/2 -translate-x-1/2" />

      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
            Pronta para cuidar de você
          </h2>
          <p className="text-primary-foreground/80 text-lg mb-8">
            Agende sua primeira consulta e descubra como a Medicina de Família pode
            transformar sua relação com a saúde.
          </p>
          <Button
            size="lg"
            className="rounded-full px-10 text-base bg-primary-foreground text-primary hover:bg-primary-foreground/90"
            onClick={() => document.getElementById('programas')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Agendar minha consulta
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
