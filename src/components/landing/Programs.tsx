import { motion } from "framer-motion";
import { Check, MoveRight, PhoneCall } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const plans = [
  {
    name: "Essencial",
    price: "R$ 1.260",
    period: "/ trimestre",
    badge: false,
    description:
      "Para quem busca acompanhamento contínuo com consultas regulares e suporte digital.",
    features: [
      { title: "3 consultas por trimestre", desc: "Acompanhamento mensal regular." },
      { title: "Acesso à plataforma digital", desc: "Seus exames e histórico online." },
      { title: "Análise de exames", desc: "Interpretação completa dos resultados." },
    ],
    buttonText: "Começar agora",
    buttonIcon: MoveRight,
    buttonVariant: "outline" as const,
  },
  {
    name: "Completo",
    price: "R$ 1.500",
    period: "/ trimestre",
    badge: true,
    description:
      "O plano mais procurado. Cuidado ampliado com arteterapia e suporte estendido.",
    features: [
      { title: "4 consultas por trimestre", desc: "Mais frequência no acompanhamento." },
      { title: "Análise prioritária de exames", desc: "Resultados analisados com prioridade." },
      { title: "Sessão de arteterapia inclusa", desc: "Cuidado integral corpo e mente." },
    ],
    buttonText: "Escolher Completo",
    buttonIcon: MoveRight,
    buttonVariant: "default" as const,
  },
  {
    name: "Premium",
    price: "R$ 1.680",
    period: "/ trimestre",
    badge: false,
    description:
      "Cuidado completo e personalizado para quem quer o melhor acompanhamento possível.",
    features: [
      { title: "5 consultas por trimestre", desc: "Máxima frequência de acompanhamento." },
      { title: "2 sessões de arteterapia", desc: "Saúde emocional como prioridade." },
      { title: "Suporte prioritário 24h", desc: "Canal direto com a Dra. Mayra." },
    ],
    buttonText: "Escolher Premium",
    buttonIcon: MoveRight,
    buttonVariant: "outline" as const,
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
          <Badge variant="outline" className="text-sm font-medium tracking-widest">
            Programas
          </Badge>
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mt-4 font-serif tracking-tight">
            Escolha o cuidado ideal para você
          </h2>
          <p className="text-muted-foreground mt-4 max-w-2xl mx-auto text-lg">
            Programas trimestrais pensados para oferecer acompanhamento contínuo e personalizado.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <Card className="w-full rounded-2xl h-full flex flex-col">
                <CardHeader>
                  <CardTitle className="flex flex-row items-center gap-4 font-serif">
                    {plan.name}
                    {plan.badge && (
                      <Badge className="bg-primary text-primary-foreground">
                        Mais popular
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription className="text-sm">
                    {plan.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col flex-1">
                  <div className="flex flex-col gap-8 flex-1 justify-between">
                    <div>
                      <p className="flex items-baseline gap-1">
                        <span className="text-4xl font-serif font-bold">{plan.price}</span>
                        <span className="text-sm text-muted-foreground">
                          {plan.period}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-col gap-4">
                      {plan.features.map((feature) => (
                        <div key={feature.title} className="flex flex-row gap-3">
                          <Check className="w-4 h-4 mt-1 text-primary shrink-0" />
                          <div className="flex flex-col">
                            <p className="text-sm font-medium">{feature.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {feature.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <Button
                      variant={plan.buttonVariant}
                      className="w-full gap-2 rounded-full mt-auto"
                    >
                      {plan.buttonText} <plan.buttonIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Família Integral */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Card className="mt-12 max-w-3xl mx-auto rounded-2xl">
            <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-center md:text-left">
                <CardTitle className="font-serif text-2xl mb-2">Família Integral</CardTitle>
                <CardDescription className="text-sm max-w-md">
                  Programa especial para famílias. Condições diferenciadas para 2 ou mais membros da mesma família.
                </CardDescription>
              </div>
              <Button variant="outline" className="rounded-full gap-2 whitespace-nowrap">
                Fale conosco <PhoneCall className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
