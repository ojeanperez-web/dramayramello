import { motion } from "framer-motion";

const objections = [
  {
    question: "Já tenho um médico. Por que precisaria de outro?",
    answer: "A Medicina de Família não substitui especialistas — ela integra e coordena todos os seus cuidados, garantindo que nada fique perdido entre consultas.",
  },
  {
    question: "Consulta online funciona de verdade?",
    answer: "Para acompanhamento, retornos e orientações, a telemedicina é extremamente eficaz. Consultas presenciais são mantidas quando necessário.",
  },
  {
    question: "Como funciona a arteterapia na medicina?",
    answer: "A arteterapia é uma ferramenta terapêutica reconhecida que ajuda no autoconhecimento, manejo do estresse e tratamento de questões emocionais.",
  },
  {
    question: "Como são feitas as receitas e pedidos de exames em uma consulta online?",
    answer: "As receitas e pedidos de exames são emitidos digitalmente com assinatura eletrônica válida, enviados diretamente para o seu e-mail ou WhatsApp, podendo ser utilizados em qualquer farmácia ou laboratório.",
  },
  {
    question: "Faço uso de uma medicação controlada. Terei que agendar uma consulta todas as vezes que precisar de uma receita?",
    answer: "Não necessariamente. No acompanhamento contínuo, as renovações de receitas controladas podem ser feitas de forma programada, sem a necessidade de uma consulta a cada renovação, desde que o quadro clínico esteja estável.",
  },
];

export function Objections() {
  return (
    <section id="duvidas" className="py-24">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-sm font-medium text-secondary tracking-widest uppercase">
            Dúvidas frequentes
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">
            Talvez você esteja se perguntando...
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {objections.map((o, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="bg-card rounded-2xl p-6 border border-border"
            >
              <h3 className="font-serif text-lg font-semibold text-foreground mb-3">{o.question}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{o.answer}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
