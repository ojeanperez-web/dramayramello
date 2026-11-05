import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import draMayra from "@/assets/dra-mayra-1.jpeg";

const credentials = [
  { value: "15+", label: "anos de experiência" },
  { value: "UNICAMP", label: "medicina de família e comunidade" },
  { value: "RQE 55908", label: "CRMSP 147045" },
];

const goToPrograms = () =>
  document.getElementById("programas")?.scrollIntoView({ behavior: "smooth" });

export function Hero() {
  return (
    <section className="relative flex min-h-screen items-center overflow-hidden pt-28 pb-20">
      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-x-12">
          {/* Text */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <p className="font-body text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              Medicina de Família e Comunidade
            </p>

            <h1 className="mt-6 font-display text-[2.5rem] font-light leading-[1.1] tracking-[-0.02em] text-foreground sm:text-5xl lg:text-[4.25rem]">
              Medicina que cuide de você{" "}
              <span className="italic font-normal text-primary">
                ao longo de toda sua vida
              </span>
            </h1>

            <p className="mt-7 max-w-md font-body text-base leading-relaxed text-muted-foreground md:text-lg">
              Acompanhamento médico contínuo e personalizado para você e sua
              família, com foco em prevenção e qualidade de vida.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Button
                size="lg"
                className="rounded-full px-8 text-base font-body"
                onClick={goToPrograms}
              >
                Agendar consulta
              </Button>
              <button
                onClick={goToPrograms}
                className="group inline-flex items-center gap-2 font-body text-sm font-medium text-foreground/70 transition-colors hover:text-primary"
              >
                Conhecer programas
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </motion.div>

          {/* Image */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            className="relative flex justify-center lg:col-span-5 lg:self-end lg:-mb-12"
          >
            <div className="relative">
              <div className="absolute left-1/2 top-1/2 h-[18rem] w-[18rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-terracotta/10 sm:h-[21rem] sm:w-[21rem] lg:h-[23rem] lg:w-[23rem]" />
              <img
                src={draMayra}
                alt="Dra. Mayra Mello"
                className="relative h-[22rem] w-[15rem] rounded-t-full rounded-b-[1.25rem] object-cover object-top sm:h-[28rem] sm:w-[18rem] lg:h-[32rem] lg:w-[20rem]"
              />
            </div>
          </motion.div>

          {/* Credentials */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="flex flex-wrap items-start gap-x-14 gap-y-6 border-t border-border pt-8 lg:col-span-12 lg:justify-between"
          >
            {credentials.map((c, i) => (
              <div
                key={c.value}
                className={
                  i === credentials.length - 1
                    ? "lg:ml-auto lg:text-right"
                    : undefined
                }
              >
                <p className="font-display text-lg font-medium text-foreground">
                  {c.value}
                </p>
                <p className="mt-1 max-w-[15rem] font-body text-[11px] uppercase leading-relaxed tracking-[0.14em] text-muted-foreground lg:max-w-none">
                  {c.label}
                </p>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
