import { motion } from "framer-motion";
import { Shield, Clock, Users, Heart } from "lucide-react";

const pillars = [
  {
    icon: Shield,
    title: "Prevenção",
    description: "Identificar riscos antes que se tornem problemas, priorizando a saúde a longo prazo.",
  },
  {
    icon: Clock,
    title: "Longitudinalidade",
    description: "Acompanhamento contínuo ao longo do tempo, construindo vínculo e confiança.",
  },
  {
    icon: Users,
    title: "Abordagem Familiar",
    description: "Compreender o contexto familiar e social para um cuidado mais completo.",
  },
  {
    icon: Heart,
    title: "Integralidade",
    description: "Olhar para todas as dimensões da saúde: física, mental, emocional e social.",
  },
];

export function Pillars() {
  return (
    <section id="sobre" className="py-24">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-sm font-medium text-secondary tracking-widest uppercase">
            Especialidade
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">
            O que é Medicina de Família?
          </h2>
          <p className="text-muted-foreground mt-4 max-w-5xl mx-auto whitespace-pre-line">
            {`É a especialidade voltada para o cuidado das pessoas em todas as fases da vida, do nascimento à velhice. Ela acompanha a pessoa dentro do seu contexto familiar e da sua comunidade, conhecendo sua história e modo de viver.\n\nDiferente de outras especialidades que focam em um órgão ou fase de vida, o médico de família olha para a pessoa como um TODO, corpo, mente, vínculos e ambiente. \n\n\nO médico de família é o guardião da saúde ao longo da vida, alguém que escuta, acolhe e caminha junto, ajudando a pessoa a viver com mais sentido e bem estar.`}
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="group bg-card rounded-2xl p-6 border border-border hover:border-primary/30 hover:shadow-lg transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <p.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-foreground mb-2">{p.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{p.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
