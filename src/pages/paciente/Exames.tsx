import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, AlertCircle, CheckCircle2, Clock, AlertTriangle, MessageCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface Exam {
  id: string;
  exam_name: string;
  file_name: string | null;
  status: string;
  patient_summary: string | null;
  full_interpretation: string | null;
  cids: string[] | null;
  created_at: string;
  analyzed_at: string | null;
}

const statusConfig: Record<string, { label: string; icon: any; className: string }> = {
  pendente: { label: "Pendente", icon: Clock, className: "bg-yellow-500/20 text-yellow-400" },
  normal: { label: "Normal", icon: CheckCircle2, className: "bg-green-500/20 text-green-400" },
  atencao: { label: "Atenção", icon: AlertTriangle, className: "bg-orange-500/20 text-orange-400" },
  urgente: { label: "Urgente", icon: AlertCircle, className: "bg-red-500/20 text-red-400" },
};

export default function PacienteExames() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [patientId, setPatientId] = useState<string | null>(null);
  const [patientName, setPatientName] = useState<string>("");
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [filter, setFilter] = useState<string>("todos");

  const fetchExams = useCallback(async (pid: string) => {
    const { data } = await supabase
      .from("exams")
      .select("*")
      .eq("patient_id", pid)
      .order("created_at", { ascending: false });
    setExams((data as Exam[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("patients")
      .select("id, full_name")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setPatientId(data.id);
          setPatientName(data.full_name);
          fetchExams(data.id);
        } else {
          setLoading(false);
        }
      });
  }, [user, fetchExams]);

  const triggerAIAnalysis = async (examId: string) => {
    try {
      await supabase.functions.invoke("analyze-exam", { body: { exam_id: examId } });
    } catch (err) {
      console.error("AI analysis error:", err);
    }
  };




  const handleUpload = async (files: FileList | null) => {
    if (!files || !user) return;
    if (!patientId) {
      toast({ title: "Erro", description: "Seu perfil de paciente não foi encontrado. Entre em contato com a clínica.", variant: "destructive" });
      return;
    }
    setUploading(true);

    const uploadedExamIds: string[] = [];

    for (const file of Array.from(files)) {
      const filePath = `${user.id}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from("exams").upload(filePath, file);

      if (uploadError) {
        toast({ title: "Erro no upload", description: uploadError.message, variant: "destructive" });
        continue;
      }

      const { data: urlData } = supabase.storage.from("exams").getPublicUrl(filePath);
      const examName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");

      const { data: insertedExam } = await supabase.from("exams").insert({
        patient_id: patientId,
        exam_name: examName,
        file_name: file.name,
        file_url: urlData.publicUrl,
        uploaded_by: user.id,
      }).select("id").single();

      if (insertedExam) uploadedExamIds.push(insertedExam.id);
    }

    // Trigger AI analysis in background for each exam
    uploadedExamIds.forEach((id) => triggerAIAnalysis(id));

    const whatsappMsg = encodeURIComponent(
      `Olá Dra., ${patientName} por aqui. Acabei de subir um novo exame na plataforma. Qualquer coisa estou por aqui.`
    );
    const whatsappUrl = `https://wa.me/5519999959730?text=${whatsappMsg}`;

    toast({
      title: "Exames enviados com sucesso!",
      description: "A Amélia está analisando seus exames.",
      action: (
        <ToastAction altText="Avisar a Dra. Mayra" onClick={() => window.open(whatsappUrl, "_blank")}>
          <MessageCircle className="w-4 h-4 mr-1" />
          Avisar Dra.
        </ToastAction>
      ),
      duration: 15000,
    });

    fetchExams(patientId);
    setUploading(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleUpload(e.dataTransfer.files);
  };

  const filtered = filter === "todos" ? exams : exams.filter((e) => e.status === filter);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold">Meus Exames</h1>
        <p className="text-muted-foreground mt-1">Envie exames e acompanhe os diagnósticos.</p>
      </div>

      {/* Upload Zone */}
      <Card
        className={cn(
          "border-dashed border-2 transition-colors",
          dragOver ? "border-primary bg-primary/5" : "border-border"
        )}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <CardContent className="p-8 text-center space-y-3">
          <Upload className="w-10 h-10 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">
            Arraste arquivos aqui ou clique para selecionar
          </p>
          <p className="text-xs text-muted-foreground">PDF, JPG, PNG, DOC, XLSX</p>
          <div>
            <Input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xlsx"
              onChange={(e) => handleUpload(e.target.files)}
              className="hidden"
              id="file-upload"
            />
            <Button variant="outline" size="sm" asChild disabled={uploading}>
              <label htmlFor="file-upload" className="cursor-pointer">
                {uploading ? "Enviando..." : "Selecionar Arquivos"}
              </label>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {["todos", "pendente", "normal", "atencao", "urgente"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs border transition-colors capitalize",
              filter === f ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"
            )}
          >
            {f === "todos" ? "Todos" : f === "atencao" ? "Atenção" : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Exams Grid */}
      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Nenhum exame encontrado.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((exam) => {
            const sc = statusConfig[exam.status] || statusConfig.pendente;
            const Icon = sc.icon;
            return (
              <Card
                key={exam.id}
                className="cursor-pointer hover:border-primary/30 transition-colors"
                onClick={() => exam.status !== "pendente" && setSelectedExam(exam)}
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <p className="text-sm font-medium line-clamp-1">{exam.exam_name}</p>
                    </div>
                    <Badge className={cn("text-xs", sc.className)}>
                      <Icon className="w-3 h-3 mr-1" />
                      {sc.label}
                    </Badge>
                  </div>
                  {exam.file_name && (
                    <p className="text-xs text-muted-foreground truncate">{exam.file_name}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Enviado em {format(new Date(exam.created_at), "dd/MM/yyyy")}
                  </p>
                  {exam.patient_summary && (
                    <p className="text-xs text-foreground/80 line-clamp-2">{exam.patient_summary}</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Diagnosis Modal */}
      <Dialog open={!!selectedExam} onOpenChange={() => setSelectedExam(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">{selectedExam?.exam_name}</DialogTitle>
          </DialogHeader>
          {selectedExam && (() => {
            const sc = statusConfig[selectedExam.status] || statusConfig.pendente;
            const Icon = sc.icon;
            return (
              <div className="space-y-4">
                <div className={cn("flex items-center gap-2 p-3 rounded-lg", sc.className)}>
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{sc.label}</span>
                </div>

                {selectedExam.patient_summary && (
                  <div>
                    <p className="text-sm font-medium mb-1">Resumo</p>
                    <p className="text-sm text-muted-foreground">{selectedExam.patient_summary}</p>
                  </div>
                )}

                {selectedExam.full_interpretation && (
                  <div>
                    <p className="text-sm font-medium mb-1">Interpretação Completa</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedExam.full_interpretation}</p>
                  </div>
                )}

                {selectedExam.cids && selectedExam.cids.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-1">CIDs</p>
                    <div className="flex flex-wrap gap-1">
                      {selectedExam.cids.map((cid, i) => (
                        <Badge key={i} variant="outline" className="text-xs">{cid}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {selectedExam.analyzed_at && (
                  <p className="text-xs text-muted-foreground">
                    Analisado em {format(new Date(selectedExam.analyzed_at), "dd/MM/yyyy 'às' HH:mm")}
                  </p>
                )}
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
