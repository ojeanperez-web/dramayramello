import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Plus, ChevronLeft, ChevronRight, CalendarCheck } from "lucide-react";

const hours = Array.from({ length: 20 }, (_, i) => {
  const h = Math.floor(i / 2) + 8;
  const m = i % 2 === 0 ? "00" : "30";
  return `${h.toString().padStart(2, "0")}:${m}`;
});
const weekDays = ["Seg", "Ter", "Qua", "Qui", "Sex"];

const typeColors: Record<string, string> = {
  avulsa: "bg-primary/20 text-primary border-primary/30",
  programa: "bg-secondary/20 text-secondary border-secondary/30",
  familiar: "bg-accent text-accent-foreground border-accent",
  arteterapia: "bg-primary/10 text-primary border-primary/20",
  retorno: "bg-muted text-muted-foreground border-muted",
  telemedicina: "bg-secondary/10 text-secondary border-secondary/20",
};

const typeLabels: Record<string, string> = {
  avulsa: "Avulsa", programa: "Programa", familiar: "Familiar",
  arteterapia: "Arteterapia", retorno: "Retorno", telemedicina: "Telemedicina",
};

const statusLabels: Record<string, string> = {
  agendada: "Agendada", confirmada: "Confirmada", realizada: "Realizada",
  cancelada: "Cancelada", faltou: "Faltou",
};

export default function Agenda() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [appointments, setAppointments] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("09:00");
  const [newPatientId, setNewPatientId] = useState("");
  const [newType, setNewType] = useState("avulsa");
  const [newNotes, setNewNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [availabilityMode, setAvailabilityMode] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<Set<string>>(new Set());
  const [savingSlot, setSavingSlot] = useState(false);
  const { toast } = useToast();

  const weekDates = Array.from({ length: 5 }, (_, i) => addDays(weekStart, i));

  useEffect(() => { fetchWeek(); fetchAvailability(); }, [weekStart]);
  useEffect(() => { fetchPatients(); }, []);

  const fetchPatients = async () => {
    const { data } = await supabase.from("patients").select("id, full_name").order("full_name");
    setPatients(data ?? []);
  };

  const fetchWeek = async () => {
    const start = format(weekStart, "yyyy-MM-dd");
    const end = format(addDays(weekStart, 4), "yyyy-MM-dd");
    const { data } = await supabase
      .from("appointments")
      .select("*, patients(full_name)")
      .gte("scheduled_date", start)
      .lte("scheduled_date", end)
      .order("scheduled_time");
    setAppointments(data ?? []);
  };

  const fetchAvailability = async () => {
    const start = format(weekStart, "yyyy-MM-dd");
    const end = format(addDays(weekStart, 4), "yyyy-MM-dd");
    const { data } = await supabase
      .from("availability_slots")
      .select("slot_date, slot_time")
      .gte("slot_date", start)
      .lte("slot_date", end);
    const set = new Set<string>();
    data?.forEach((s: any) => set.add(`${s.slot_date}_${s.slot_time.slice(0, 5)}`));
    setAvailableSlots(set);
  };

  const slotKey = (date: Date, time: string) => `${format(date, "yyyy-MM-dd")}_${time}`;

  const toggleSlot = async (date: Date, time: string) => {
    const key = slotKey(date, time);
    const dateStr = format(date, "yyyy-MM-dd");
    setSavingSlot(true);

    if (availableSlots.has(key)) {
      await supabase
        .from("availability_slots")
        .delete()
        .eq("slot_date", dateStr)
        .eq("slot_time", time);
      setAvailableSlots((prev) => { const n = new Set(prev); n.delete(key); return n; });
    } else {
      await supabase
        .from("availability_slots")
        .insert({ slot_date: dateStr, slot_time: time });
      setAvailableSlots((prev) => new Set(prev).add(key));
    }
    setSavingSlot(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from("appointments").insert({
      patient_id: newPatientId,
      appointment_type: newType,
      scheduled_date: newDate,
      scheduled_time: newTime,
      notes: newNotes || null,
    });
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else { toast({ title: "Consulta agendada" }); setModalOpen(false); fetchWeek(); }
    setLoading(false);
  };

  const openNewModal = (date?: Date, time?: string) => {
    setNewDate(date ? format(date, "yyyy-MM-dd") : "");
    setNewTime(time || "09:00");
    setNewPatientId("");
    setNewType("avulsa");
    setNewNotes("");
    setSelectedAppointment(null);
    setModalOpen(true);
  };

  const getAppointmentsAt = (date: Date, hour: string) =>
    appointments.filter((a) => a.scheduled_date === format(date, "yyyy-MM-dd") && a.scheduled_time?.startsWith(hour));

  const todayAppointments = appointments.filter(
    (a) => a.scheduled_date === format(new Date(), "yyyy-MM-dd")
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-bold">Agenda</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-muted-foreground" />
            <Label htmlFor="availability-mode" className="text-sm cursor-pointer">Disponibilidade</Label>
            <Switch
              id="availability-mode"
              checked={availabilityMode}
              onCheckedChange={setAvailabilityMode}
            />
          </div>
          {!availabilityMode && (
            <Button onClick={() => openNewModal()} className="gap-2">
              <Plus className="w-4 h-4" /> Nova Consulta
            </Button>
          )}
        </div>
      </div>

      {availabilityMode && (
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 text-sm text-primary">
          <strong>Modo Disponibilidade:</strong> Clique nas células para marcar/desmarcar horários disponíveis para pacientes.
        </div>
      )}

      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        {/* Sidebar */}
        <div className="space-y-4">
          <Card className="bg-card border-border">
            <CardContent className="p-3">
              <Calendar
                mode="single"
                selected={weekStart}
                onSelect={(d) => d && setWeekStart(startOfWeek(d, { weekStartsOn: 1 }))}
                className="pointer-events-auto"
              />
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Hoje</CardTitle>
            </CardHeader>
            <CardContent>
              {todayAppointments.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sem consultas hoje.</p>
              ) : (
                <div className="space-y-2">
                  {todayAppointments.map((a) => (
                    <div key={a.id} className="text-xs flex justify-between">
                      <span className="font-medium">{(a.patients as any)?.full_name}</span>
                      <span className="text-muted-foreground">{a.scheduled_time?.slice(0, 5)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Grid */}
        <Card className="bg-card border-border overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setWeekStart(addDays(weekStart, -7))}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <CardTitle className="text-base font-serif">
                {format(weekStart, "dd MMM", { locale: ptBR })} — {format(addDays(weekStart, 4), "dd MMM yyyy", { locale: ptBR })}
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setWeekStart(addDays(weekStart, 7))}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs min-w-[600px]">
              <thead>
                <tr>
                  <th className="w-16 p-2 text-left text-muted-foreground font-medium border-b border-border" />
                  {weekDates.map((d, i) => (
                    <th key={i} className={`p-2 text-center font-medium border-b border-border ${isSameDay(d, new Date()) ? "text-primary" : "text-muted-foreground"}`}>
                      <div>{weekDays[i]}</div>
                      <div className="text-lg font-serif">{format(d, "dd")}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {hours.map((h) => (
                  <tr key={h}>
                    <td className="p-2 text-muted-foreground border-r border-border align-top">{h}</td>
                    {weekDates.map((d, i) => {
                      const apps = getAppointmentsAt(d, h);
                      const key = slotKey(d, h);
                      const isAvailable = availableSlots.has(key);

                      if (availabilityMode) {
                        return (
                          <td
                            key={i}
                            className={`p-1 border-r border-b border-border min-h-[36px] align-top cursor-pointer transition-colors ${
                              isAvailable
                                ? "bg-green-500/15 hover:bg-green-500/25"
                                : "hover:bg-accent/30"
                            }`}
                            onClick={() => !savingSlot && toggleSlot(d, h)}
                          >
                            {isAvailable && (
                              <div className="flex items-center justify-center h-full">
                                <CalendarCheck className="w-3.5 h-3.5 text-green-600" />
                              </div>
                            )}
                          </td>
                        );
                      }

                      return (
                        <td
                          key={i}
                          className={`p-1 border-r border-b border-border min-h-[36px] align-top cursor-pointer transition-colors ${
                            isAvailable && apps.length === 0
                              ? "bg-green-500/5 hover:bg-accent/30"
                              : "hover:bg-accent/30"
                          }`}
                          onClick={() => apps.length === 0 && openNewModal(d, h)}
                        >
                          {apps.map((a) => (
                            <div
                              key={a.id}
                              onClick={(e) => { e.stopPropagation(); setSelectedAppointment(a); }}
                              className={`p-1.5 rounded-md mb-1 border cursor-pointer text-[11px] leading-tight ${typeColors[a.appointment_type] || ""}`}
                            >
                              <p className="font-medium truncate">{(a.patients as any)?.full_name}</p>
                              <p className="opacity-70">{a.scheduled_time?.slice(0, 5)}</p>
                            </div>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* Detail panel */}
      {selectedAppointment && (
        <Dialog open={!!selectedAppointment} onOpenChange={() => setSelectedAppointment(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif">Detalhes da Consulta</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              <div><span className="text-muted-foreground">Paciente:</span> <span className="font-medium">{(selectedAppointment.patients as any)?.full_name}</span></div>
              <div><span className="text-muted-foreground">Tipo:</span> <Badge variant="secondary" className="ml-2 rounded-full">{typeLabels[selectedAppointment.appointment_type]}</Badge></div>
              <div><span className="text-muted-foreground">Data:</span> {format(new Date(selectedAppointment.scheduled_date), "dd/MM/yyyy")}</div>
              <div><span className="text-muted-foreground">Horário:</span> {selectedAppointment.scheduled_time?.slice(0, 5)}</div>
              <div><span className="text-muted-foreground">Status:</span> <Badge variant="outline" className="ml-2 rounded-full">{statusLabels[selectedAppointment.status]}</Badge></div>
              {selectedAppointment.notes && <div><span className="text-muted-foreground">Notas:</span><p className="mt-1">{selectedAppointment.notes}</p></div>}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* New appointment modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">Nova Consulta</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label>Paciente *</Label>
              <Select value={newPatientId} onValueChange={setNewPatientId} required>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data *</Label>
                <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Horário *</Label>
                <Input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select value={newType} onValueChange={setNewType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(typeLabels).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Notas</Label>
              <Textarea value={newNotes} onChange={(e) => setNewNotes(e.target.value)} rows={3} />
            </div>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={loading || !newPatientId}>
                {loading ? "Agendando..." : "Agendar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
