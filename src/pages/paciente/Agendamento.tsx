import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format, isPast, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, CalendarDays, Clock, ClipboardCheck, PartyPopper, AlertCircle } from "lucide-react";

const steps = [
  { label: "Tipo", icon: ClipboardCheck },
  { label: "Data & Hora", icon: CalendarDays },
  { label: "Confirmar", icon: Check },
  { label: "Sucesso", icon: PartyPopper },
];

interface Credit {
  id: string;
  credit_type: string;
  total: number;
  used: number;
  source: string;
  expires_at: string;
}

const sourceLabels: Record<string, string> = {
  essencial: "Essencial",
  completo: "Completo",
  cuidado_total: "Cuidado Total",
  avulsa_online: "Avulsa Online",
  avulsa_presencial: "Avulsa Presencial",
};

export default function Agendamento() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [consultType, setConsultType] = useState<"online" | "presencial" | "">("");
  const [selectedCreditId, setSelectedCreditId] = useState<string | null>(null);
  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [availableDates, setAvailableDates] = useState<Set<string>>(new Set());
  const [credits, setCredits] = useState<Credit[]>([]);
  const [loadingCredits, setLoadingCredits] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("patients")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setPatientId(data.id);
      });
  }, [user]);

  // Fetch credits
  useEffect(() => {
    if (!patientId) return;
    const fetchCredits = async () => {
      setLoadingCredits(true);
      const { data } = await supabase
        .from("consultation_credits")
        .select("*")
        .eq("patient_id", patientId)
        .gte("expires_at", new Date().toISOString())
        .order("expires_at");

      setCredits((data ?? []).filter((c: Credit) => c.used < c.total));
      setLoadingCredits(false);
    };
    fetchCredits();
  }, [patientId]);

  // Fetch available slots
  useEffect(() => {
    const fetchSlots = async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const { data } = await supabase
        .from("availability_slots")
        .select("slot_date, slot_time, is_booked")
        .gte("slot_date", today)
        .eq("is_booked", false)
        .order("slot_date")
        .order("slot_time");
      setAvailableSlots(data ?? []);
      const dates = new Set<string>();
      data?.forEach((s: any) => dates.add(s.slot_date));
      setAvailableDates(dates);
    };
    fetchSlots();
  }, []);

  // Group credits by type
  const creditSummary = useMemo(() => {
    const online = credits.filter((c) => c.credit_type === "online");
    const presencial = credits.filter((c) => c.credit_type === "presencial");
    const onlineAvail = online.reduce((sum, c) => sum + (c.total - c.used), 0);
    const presencialAvail = presencial.reduce((sum, c) => sum + (c.total - c.used), 0);
    return { online: onlineAvail, presencial: presencialAvail, total: onlineAvail + presencialAvail };
  }, [credits]);

  // Get available credits for the selected type (presencial can be downgraded to online)
  const creditsForType = useMemo(() => {
    if (!consultType) return [];
    if (consultType === "online") {
      return [
        ...credits.filter((c) => c.credit_type === "online"),
        ...credits.filter((c) => c.credit_type === "presencial"),
      ];
    }
    return credits.filter((c) => c.credit_type === "presencial");
  }, [credits, consultType]);

  const slotsForDate = date
    ? availableSlots
        .filter((s: any) => s.slot_date === format(date, "yyyy-MM-dd"))
        .map((s: any) => s.slot_time.slice(0, 5))
    : [];

  const fullHourSlots = slotsForDate.filter((s) => s.endsWith(":00"));
  const morningSlots = fullHourSlots.filter((s) => parseInt(s) < 12);
  const afternoonSlots = fullHourSlots.filter((s) => parseInt(s) >= 12);

  const handleSubmit = async () => {
    if (!patientId || !date || !time || !consultType || !selectedCreditId) return;
    setSubmitting(true);

    const dateStr = format(date, "yyyy-MM-dd");

    // Mark slot as booked
    await supabase
      .from("availability_slots")
      .update({ is_booked: true })
      .eq("slot_date", dateStr)
      .eq("slot_time", time);

    // Create appointment
    const { error } = await supabase.from("appointments").insert({
      patient_id: patientId,
      appointment_type: consultType,
      scheduled_date: dateStr,
      scheduled_time: time,
      notes: notes || null,
    });

    if (error) {
      setSubmitting(false);
      toast({ title: "Erro ao agendar", description: error.message, variant: "destructive" });
      return;
    }

    // Increment used count on the credit
    const credit = credits.find((c) => c.id === selectedCreditId);
    if (credit) {
      await supabase
        .from("consultation_credits")
        .update({ used: credit.used + 1 })
        .eq("id", selectedCreditId);
    }

    // Update local state
    setAvailableSlots((prev) =>
      prev.filter((s: any) => !(s.slot_date === dateStr && s.slot_time.slice(0, 5) === time))
    );
    setCredits((prev) =>
      prev.map((c) => c.id === selectedCreditId ? { ...c, used: c.used + 1 } : c).filter((c) => c.used < c.total)
    );
    setSubmitting(false);
    setStep(3);
  };

  const isDateAvailable = (d: Date) => {
    if (isPast(startOfDay(d)) && startOfDay(d) < startOfDay(new Date())) return false;
    return availableDates.has(format(d, "yyyy-MM-dd"));
  };

  const selectedCredit = credits.find((c) => c.id === selectedCreditId);

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold">Agendar Consulta</h1>
        <p className="text-muted-foreground mt-1">Siga os passos para marcar seu horário.</p>
      </div>

      {/* Credits Summary */}
      {!loadingCredits && step < 3 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-5">
            <p className="text-sm font-medium mb-3">Seus Créditos de Consulta</p>
            {creditSummary.total === 0 ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <AlertCircle className="w-4 h-4" />
                <p className="text-sm">Você não possui créditos disponíveis. Adquira um plano ou consulta avulsa.</p>
              </div>
            ) : (
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{creditSummary.online}</Badge>
                  <span className="text-sm">Online</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{creditSummary.presencial}</Badge>
                  <span className="text-sm">Presencial</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Progress Bar */}
      <div className="flex items-center justify-between">
        {steps.map((s, i) => (
          <div key={s.label} className="flex items-center gap-2 flex-1">
            <div
              className={cn(
                "w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium transition-colors",
                i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              )}
            >
              <s.icon className="w-4 h-4" />
            </div>
            <span className={cn("text-xs hidden sm:block", i <= step ? "text-foreground" : "text-muted-foreground")}>
              {s.label}
            </span>
            {i < steps.length - 1 && (
              <div className={cn("flex-1 h-0.5 mx-2", i < step ? "bg-primary" : "bg-muted")} />
            )}
          </div>
        ))}
      </div>

      {/* Step 0: Choose consultation type */}
      {step === 0 && (
        <div className="space-y-4">
          {creditSummary.total === 0 ? (
            <Card>
              <CardContent className="p-8 text-center space-y-3">
                <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto" />
                <p className="text-muted-foreground">Você precisa adquirir um plano ou consulta avulsa para agendar.</p>
                <Button variant="outline" onClick={() => window.location.href = "/#programas"}>
                  Ver Planos
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card
                onClick={() => {
                  if (creditSummary.online + creditSummary.presencial === 0) return;
                  setConsultType("online");
                  const onlineCredits = credits.filter((c) => c.credit_type === "online");
                  const presencialCredits = credits.filter((c) => c.credit_type === "presencial");
                  const firstCredit = onlineCredits[0] || presencialCredits[0];
                  setSelectedCreditId(firstCredit?.id || null);
                  setStep(1);
                }}
                className={cn(
                  "cursor-pointer transition-all hover:border-primary/50",
                  creditSummary.online + creditSummary.presencial === 0 && "opacity-50 cursor-not-allowed"
                )}
              >
                <CardContent className="p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">Consulta Online</p>
                      <p className="text-xs text-muted-foreground mt-1">Telemedicina</p>
                    </div>
                    <div className="text-right">
                      <Badge>{creditSummary.online + creditSummary.presencial} disponíveis</Badge>
                      {creditSummary.presencial > 0 && creditSummary.online === 0 && (
                        <p className="text-[10px] text-amber-500 mt-1">usando crédito presencial</p>
                      )}
                      {creditSummary.presencial > 0 && creditSummary.online > 0 && (
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {creditSummary.online} online + {creditSummary.presencial} presencial
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Presencial card */}
              <Card
                onClick={() => {
                  if (creditSummary.presencial === 0) return;
                  setConsultType("presencial");
                  const firstCredit = credits.filter((c) => c.credit_type === "presencial")[0];
                  setSelectedCreditId(firstCredit?.id || null);
                  setStep(1);
                }}
                className={cn(
                  "cursor-pointer transition-all hover:border-primary/50",
                  creditSummary.presencial === 0 && "opacity-50 cursor-not-allowed"
                )}
              >
                <CardContent className="p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">Consulta Presencial</p>
                      <p className="text-xs text-muted-foreground mt-1">Santa Bárbara d'Oeste</p>
                    </div>
                    <Badge>{creditSummary.presencial} disponíveis</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Credit details */}
          {credits.length > 0 && (
            <Card>
              <CardContent className="p-5">
                <p className="text-sm font-medium mb-3">Detalhes dos seus créditos</p>
                <div className="space-y-2">
                  {credits.map((c) => (
                    <div key={c.id} className="flex justify-between items-center text-sm border-b border-border/50 pb-2 last:border-0">
                      <div>
                        <span className="font-medium">{sourceLabels[c.source] || c.source}</span>
                        <span className="text-muted-foreground ml-2">({c.credit_type})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground">
                          {c.total - c.used}/{c.total} restante{c.total - c.used !== 1 ? "s" : ""}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Expira {format(new Date(c.expires_at), "dd/MM/yyyy")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Step 1: Date & Time */}
      {step === 1 && (
        <div className="space-y-6">
          {/* Credit selector if multiple credits available */}
          {creditsForType.length > 1 && (
            <Card>
              <CardContent className="p-5">
                <p className="text-sm font-medium mb-3">Usar crédito de:</p>
                <div className="space-y-2">
                  {creditsForType.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCreditId(c.id)}
                      className={cn(
                        "w-full text-left p-3 rounded-lg border text-sm transition-colors",
                        selectedCreditId === c.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      )}
                    >
                      <div className="flex justify-between">
                        <span className="font-medium">
                          {sourceLabels[c.source] || c.source}
                          {c.credit_type !== consultType && (
                            <span className="text-xs text-amber-500 ml-2">⚡ usando crédito presencial como online</span>
                          )}
                        </span>
                        <span className="text-muted-foreground">
                          {c.total - c.used} restante{c.total - c.used !== 1 ? "s" : ""} · Exp. {format(new Date(c.expires_at), "dd/MM/yy")}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-6">
              <p className="text-sm font-medium mb-3">Selecione a data</p>
              {availableDates.size === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  Nenhum horário disponível no momento. A Dra. Mayra ainda não liberou horários.
                </p>
              ) : (
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => { setDate(d); setTime(""); }}
                  disabled={(d) => !isDateAvailable(d)}
                  locale={ptBR}
                  className="pointer-events-auto mx-auto"
                />
              )}
            </CardContent>
          </Card>

          {date && fullHourSlots.length > 0 && (
            <Card>
              <CardContent className="p-6 space-y-4">
                {morningSlots.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2 flex items-center gap-2">
                      <Clock className="w-4 h-4" /> Manhã
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {morningSlots.map((s) => (
                        <button
                          key={s}
                          onClick={() => setTime(s)}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-sm border transition-colors",
                            time === s
                              ? "bg-primary text-primary-foreground border-primary"
                              : "border-border text-muted-foreground hover:border-primary/50"
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {afternoonSlots.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2 flex items-center gap-2">
                      <Clock className="w-4 h-4" /> Tarde
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {afternoonSlots.map((s) => (
                        <button
                          key={s}
                          onClick={() => setTime(s)}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-sm border transition-colors",
                            time === s
                              ? "bg-primary text-primary-foreground border-primary"
                              : "border-border text-muted-foreground hover:border-primary/50"
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => { setStep(0); setConsultType(""); setSelectedCreditId(null); }}>Voltar</Button>
            <Button onClick={() => setStep(2)} disabled={!date || !time || !selectedCreditId}>Continuar</Button>
          </div>
        </div>
      )}

      {/* Step 2: Confirm */}
      {step === 2 && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6 space-y-4">
              <h3 className="font-serif text-xl font-semibold">Resumo do Agendamento</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Tipo</p>
                  <p className="font-medium">{consultType === "online" ? "Online" : "Presencial"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Crédito utilizado</p>
                  <p className="font-medium">
                    {sourceLabels[selectedCredit?.source || ""] || selectedCredit?.source}
                    {selectedCredit && selectedCredit.credit_type !== consultType && (
                      <span className="text-xs text-amber-500 ml-2">⚡ presencial → online</span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Data</p>
                  <p className="font-medium">
                    {date ? format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR }) : ""}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Horário</p>
                  <p className="font-medium">{time}</p>
                </div>
              </div>

              {selectedCredit && (
                <div className="bg-muted/50 rounded-lg p-3 text-sm">
                  <p className="text-muted-foreground">
                    Após este agendamento, você terá{" "}
                    <strong>{selectedCredit.total - selectedCredit.used - 1}</strong> crédito(s) restante(s) neste pacote.
                  </p>
                </div>
              )}

              <div>
                <p className="text-sm text-muted-foreground mb-2">Observações (opcional)</p>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Alguma informação adicional para a Dra. Mayra..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setStep(1)}>Voltar</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Agendando..." : "Confirmar Agendamento"}
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Success */}
      {step === 3 && (
        <Card>
          <CardContent className="p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
              <PartyPopper className="w-8 h-8 text-green-400" />
            </div>
            <h3 className="font-serif text-2xl font-bold">Consulta Agendada!</h3>
            <p className="text-muted-foreground">
              Sua consulta <strong>{consultType === "online" ? "Online" : "Presencial"}</strong> está marcada para{" "}
              <strong>{date ? format(date, "dd/MM/yyyy") : ""}</strong> às <strong>{time}</strong>.
            </p>
            <p className="text-xs text-muted-foreground">Você receberá uma confirmação por e-mail.</p>
            <Button
              onClick={() => { setStep(0); setConsultType(""); setSelectedCreditId(null); setDate(undefined); setTime(""); setNotes(""); }}
              variant="outline"
              className="mt-4"
            >
              Agendar outra consulta
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
