import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import draMayra from "@/assets/dra-mayra-1.jpeg";

const metrics = [
  { value: "15+", label: "anos de experiência" },
  { value: "UNICAMP", label: "Residência em medicina de família e comunidade (UNICAMP) \ne título de especialista pela Sociedade Brasileira de Medicina de Família e Comunidade\n" },
  { value: "RQE", label: "55908" },
];

export function Hero() {
  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden">
      {/* Background subtle pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-accent/30" />

      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Text */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block text-sm font-medium text-secondary tracking-widest uppercase mb-4">
              Medicina de Família e Comunidade
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight mb-6">
              Medicina que cuide de você{" "}
              <span className="text-primary italic">ao longo de toda sua vida</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-lg mb-8 font-sans">
              Acompanhamento médico contínuo e personalizado para você e sua família,
              com foco em prevenção e qualidade de vida.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="rounded-full px-8 text-base" onClick={() => document.getElementById('programas')?.scrollIntoView({ behavior: 'smooth' })}>
                Agendar consulta
              </Button>
              <Button variant="outline" size="lg" className="rounded-full px-8 text-base" onClick={() => document.getElementById('programas')?.scrollIntoView({ behavior: 'smooth' })}>
                Conhecer programas
              </Button>
            </div>

            {/* Metrics */}
            <div className="flex gap-8 mt-12 pt-8 border-t border-border py-[33px] my-[46px]">
              {metrics.map((m) => (
                <div key={m.label}>
                  <p className="font-serif font-bold text-primary text-xl">{m.value}</p>
                  <p className="text-sm text-muted-foreground">{m.label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative hidden lg:block"
          >
            <div className="relative rounded-3xl overflow-hidden shadow-2xl">
              <img
                src={draMayra}
                alt="Dra. Mayra Mello"
                className="w-full h-[600px] object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/20 to-transparent" />
            </div>
            {/* Floating card */}
            <div className="absolute -bottom-6 -left-6 bg-card rounded-2xl p-5 shadow-xl border border-border">
              <p className="text-sm font-medium text-foreground">CRMSP 147045</p>
              <p className="text-xs text-muted-foreground">Medicina de Família e Comunidade</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
