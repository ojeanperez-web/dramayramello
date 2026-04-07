import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import draMayra from "@/assets/dra-mayra-2.jpeg";

const timeline = [
  { year: "2010", text: "Graduação em Medicina - Universidade do Vale do Sapucaí" },
  { year: "2013", text: "Pós-graduação em Dermatologia - \nCentro de Ensino Superior de Valença\n" },
  { year: "2015", text: "Residência em Medicina de Família e Comunidade - UNICAMP" },
  { year: "2025", text: "Pós-graduação em Arteterapia (em curso)" },
];

const tags = [
  "Medicina de Família", "Prevenção", "Saúde Mental",
  "Arteterapia", "Medicina Integrativa", "Saúde da Mulher",
];

export function Profile() {
  return (
    <section className="py-24">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Photo */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="rounded-3xl overflow-hidden shadow-2xl">
              <img
                src={draMayra}
                alt="Dra. Mayra Mello - Perfil profissional"
                className="w-full h-[500px] object-cover object-[center_15%]"
              />
            </div>
          </motion.div>

          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <span className="text-sm font-medium text-secondary tracking-widest uppercase">
              Quem sou eu
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2 mb-6">
              Dra. Mayra Mello
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-8 whitespace-pre-line">
              Sou uma Médica de Família apaixonada pelo cuidado integral.{"\n\n"}
              Acredito que a medicina mais efetiva é aquela que conhece sua história, respeita seu tempo e caminha ao seu lado. Na prática combino a medicina baseada em evidências, a escuta ativa e algumas práticas integrativas para a maior efetividade do tratamento.{"\n\n"}
              Sou apaixonada por arte e trabalhos manuais e atualmente curso pós graduação em arteterapia.
            </p>

            {/* Timeline */}
            <div className="space-y-4 mb-8">
              {timeline.map((t) => (
                <div key={t.year} className="flex items-center gap-4">
                  <span className="text-sm font-bold text-primary font-serif w-12">{t.year}</span>
                  <div className="w-2 h-2 rounded-full bg-primary/40" />
                  <span className="text-sm text-foreground whitespace-pre-line">{t.text}</span>
                </div>
              ))}
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="rounded-full bg-accent text-accent-foreground font-normal">
                  {tag}
                </Badge>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
