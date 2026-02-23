import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, CalendarDays, Clock, ClipboardCheck, PartyPopper } from "lucide-react";

const steps = [
  { label: "Tipo", icon: ClipboardCheck },
  { label: "Data & Hora", icon: CalendarDays },
  { label: "Confirmar", icon: Check },
  { label: "Sucesso", icon: PartyPopper },
];

const consultTypes = [
  { value: "avulsa", label: "Consulta Avulsa", price: "R$ 350", desc: "Consulta única" },
  { value: "programa", label: "Programa", price: "Incluso", desc: "Consulta do programa ativo" },
  { value: "familiar", label: "Familiar", price: "Incluso", desc: "Atendimento familiar" },
  { value: "arteterapia", label: "Arteterapia", price: "R$ 300", desc: "Sessão de arteterapia" },
  { value: "retorno", label: "Retorno", price: "R$ 250", desc: "Retorno de consulta" },
  { value: "telemedicina", label: "Telemedicina", price: "R$ 280", desc: "Atendimento online" },
];

export default function Agendamento() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [type, setType] = useState("");
  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [availableDates, setAvailableDates] = useState<Set<string>>(new Set());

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

  // Fetch all future available slots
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

  const slotsForDate = date
    ? availableSlots
        .filter((s: any) => s.slot_date === format(date, "yyyy-MM-dd"))
        .map((s: any) => s.slot_time.slice(0, 5))
    : [];

  // Filter to only show full-hour slots (1h appointments)
  const fullHourSlots = slotsForDate.filter((s) => s.endsWith(":00"));
  const morningSlots = fullHourSlots.filter((s) => parseInt(s) < 12);
  const afternoonSlots = fullHourSlots.filter((s) => parseInt(s) >= 12);

  const handleSubmit = async () => {
    if (!patientId || !date || !time || !type) return;
    setSubmitting(true);

    const dateStr = format(date, "yyyy-MM-dd");

    // Mark the slot as booked
    await supabase
      .from("availability_slots")
      .update({ is_booked: true })
      .eq("slot_date", dateStr)
      .eq("slot_time", time);

    const { error } = await supabase.from("appointments").insert({
      patient_id: patientId,
      appointment_type: type,
      scheduled_date: dateStr,
      scheduled_time: time,
      notes: notes || null,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Erro ao agendar", description: error.message, variant: "destructive" });
      return;
    }
    // Remove from local state
    setAvailableSlots((prev) =>
      prev.filter((s: any) => !(s.slot_date === dateStr && s.slot_time.slice(0, 5) === time))
    );
    setStep(3);
  };

  const selectedType = consultTypes.find((c) => c.value === type);

  const isDateAvailable = (d: Date) => {
    if (d < new Date(new Date().setHours(0, 0, 0, 0))) return false;
    return availableDates.has(format(d, "yyyy-MM-dd"));
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold">Agendar Consulta</h1>
        <p className="text-muted-foreground mt-1">Siga os passos para marcar seu horário.</p>
      </div>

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

      {/* Step 0: Type Selection */}
      {step === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {consultTypes.map((c) => (
            <Card
              key={c.value}
              onClick={() => { setType(c.value); setStep(1); }}
              className={cn(
                "cursor-pointer transition-all hover:border-primary/50",
                type === c.value && "border-primary ring-1 ring-primary"
              )}
            >
              <CardContent className="p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{c.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{c.desc}</p>
                  </div>
                  <span className="text-sm font-semibold text-primary">{c.price}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Step 1: Date & Time */}
      {step === 1 && (
        <div className="space-y-6">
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

          {date && slotsForDate.length > 0 && (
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
            <Button variant="outline" onClick={() => setStep(0)}>Voltar</Button>
            <Button onClick={() => setStep(2)} disabled={!date || !time}>Continuar</Button>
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
                  <p className="font-medium">{selectedType?.label}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Valor</p>
                  <p className="font-medium">{selectedType?.price}</p>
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
              Sua consulta <strong>{selectedType?.label}</strong> está marcada para{" "}
              <strong>{date ? format(date, "dd/MM/yyyy") : ""}</strong> às <strong>{time}</strong>.
            </p>
            <p className="text-xs text-muted-foreground">Você receberá uma confirmação por e-mail.</p>
            <Button
              onClick={() => { setStep(0); setType(""); setDate(undefined); setTime(""); setNotes(""); }}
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
