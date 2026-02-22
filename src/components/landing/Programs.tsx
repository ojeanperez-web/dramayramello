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
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const plans = [
  {
    name: "Essencial",
    priceId: "price_1T3jOm44m5fEdcfkynBXFbrK",
    price: "R$ 530",
    period: "/ ano",
    badge: false,
    description:
      "Para quem busca acompanhamento contínuo com consultas regulares e suporte digital.",
    features: [
      { title: "2 consultas online por ano", desc: "Acompanhamento médico à distância." },
      { title: "Acesso à plataforma digital", desc: "Seus exames e histórico online." },
      { title: "Análise de exames", desc: "Interpretação completa dos resultados." },
    ],
    buttonText: "Começar agora",
    buttonIcon: MoveRight,
    buttonVariant: "outline" as const,
  },
  {
    name: "Completo",
    priceId: "price_1T3j6D44m5fEdcfkdG5yPBbX",
    price: "R$ 1.250",
    period: "/ ano",
    badge: true,
    description:
      "O plano mais procurado. Cuidado ampliado com suporte estendido.",
    features: [
      { title: "2 consultas online por ano", desc: "Acompanhamento médico à distância." },
      { title: "2 consultas presenciais por ano", desc: "Atendimento presencial dedicado." },
      { title: "Acesso à plataforma digital", desc: "Seus exames e histórico online." },
      { title: "Análise prioritária de exames", desc: "Resultados analisados com prioridade." },
    ],
    buttonText: "Escolher Completo",
    buttonIcon: MoveRight,
    buttonVariant: "default" as const,
  },
  {
    name: "Cuidado Total",
    priceId: "price_1T3j8V44m5fEdcfk6geqNzim",
    price: "R$ 1.700",
    period: "/ ano",
    badge: false,
    description:
      "Cuidado completo e personalizado para quem quer o melhor acompanhamento possível.",
    features: [
      { title: "3 consultas online por ano", desc: "Máxima frequência à distância." },
      { title: "3 consultas presenciais por ano", desc: "Atendimento presencial completo." },
      { title: "Análise de exames", desc: "Interpretação completa dos resultados." },
      { title: "Suporte prioritário", desc: "Canal direto com a Dra. Mayra." },
      { title: "Convite para workshops", desc: "Acesso a futuros eventos exclusivos." },
    ],
    buttonText: "Escolher Cuidado Total",
    buttonIcon: MoveRight,
    buttonVariant: "outline" as const,
  },
];

const consultations = [
  {
    name: "Consulta Avulsa Online",
    priceId: "price_1T3jYl44m5fEdcfk5WNkPgA4",
    price: "R$ 350",
    description: "Para quem quer me conhecer.",
    buttonText: "Agendar online",
    buttonIcon: MoveRight,
  },
  {
    name: "Consulta Avulsa Presencial",
    priceId: "price_1T3jZk44m5fEdcfk3D7Njs4i",
    price: "R$ 440",
    description: "Para quem quer me conhecer ou para uma emergência.",
    location: "Santa Bárbara d'Oeste",
    buttonText: "Agendar presencial",
    buttonIcon: MoveRight,
  },
];

export function Programs() {
  const { toast } = useToast();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const handleCheckout = async (priceId: string, planName: string) => {
    setLoadingPlan(priceId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Faça login primeiro",
          description: "Você precisa estar logado para assinar um plano.",
          variant: "destructive",
        });
        window.location.href = "/login";
        return;
      }

      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { priceId },
      });

      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (err: any) {
      toast({
        title: "Erro ao iniciar pagamento",
        description: err.message || "Tente novamente mais tarde.",
        variant: "destructive",
      });
    } finally {
      setLoadingPlan(null);
    }
  };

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
            Programas anuais pensados para oferecer acompanhamento contínuo e personalizado.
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
                      onClick={() => handleCheckout(plan.priceId, plan.name)}
                      disabled={loadingPlan === plan.priceId}
                    >
                      {loadingPlan === plan.priceId ? "Processando..." : plan.buttonText}{" "}
                      <plan.buttonIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Consultas Avulsas */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-16 text-center"
        >
          <h3 className="text-2xl md:text-3xl font-bold text-foreground font-serif tracking-tight mb-2">
            Consultas Avulsas
          </h3>
          <p className="text-muted-foreground mb-8 text-lg">
            Atendimento pontual, sem compromisso com programa anual.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {consultations.map((item, i) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <Card className="w-full rounded-2xl h-full flex flex-col">
                <CardHeader>
                  <CardTitle className="font-serif">{item.name}</CardTitle>
                  <CardDescription className="text-sm">
                    {item.description}
                  </CardDescription>
                  {"location" in item && item.location && (
                    <p className="text-xs text-muted-foreground mt-1">📍 {item.location}</p>
                  )}
                </CardHeader>
                <CardContent className="flex flex-col flex-1">
                  <div className="flex flex-col gap-6 flex-1 justify-between">
                    <p className="flex items-baseline gap-1">
                      <span className="text-4xl font-serif font-bold">{item.price}</span>
                      <span className="text-sm text-muted-foreground">/ consulta</span>
                    </p>
                    <Button
                      variant="outline"
                      className="w-full gap-2 rounded-full mt-auto"
                      onClick={() => handleCheckout(item.priceId, item.name)}
                      disabled={loadingPlan === item.priceId}
                    >
                      {loadingPlan === item.priceId ? "Processando..." : item.buttonText}{" "}
                      <item.buttonIcon className="w-4 h-4" />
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
