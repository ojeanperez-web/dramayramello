import { motion } from "framer-motion";
import { CalendarDays, FileText, Stethoscope, Upload, BarChart3, MessageSquare } from "lucide-react";

const features = [
  { icon: CalendarDays, title: "Agendamento Online", desc: "Marque consultas de forma simples e rápida" },
  { icon: FileText, title: "Exames Digitais", desc: "Envie e receba laudos pela plataforma" },
  { icon: Stethoscope, title: "Ficha Clínica", desc: "Histórico médico completo e organizado" },
  { icon: Upload, title: "Upload de Documentos", desc: "Envie exames em PDF, imagem ou DICOM" },
  { icon: BarChart3, title: "Acompanhamento", desc: "Acompanhe seu programa de saúde" },
  { icon: MessageSquare, title: "Comunicação Direta", desc: "Canal direto com a Dra. Mayra" },
];

export function PlatformPreview() {
  return (
    <section className="py-24 bg-accent/30">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-sm font-medium text-secondary tracking-widest uppercase">
            Plataforma
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-2">
            Tudo que você precisa, em um só lugar
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
              className="flex items-start gap-4 bg-card rounded-xl p-5 border border-border hover:border-primary/20 transition-all"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-foreground mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
