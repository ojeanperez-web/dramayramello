import { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Send, Bot, User, Loader2, CheckCircle, MessageSquare, Heart, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import ReactMarkdown from "react-markdown";
import { AnimatePresence, motion } from "motion/react";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/amelia-chat`;
const WHATSAPP_NUMBER = "5519999959730";
const WHATSAPP_MSG = encodeURIComponent(
  "Olá, passei pela Amélia agora e ela me pediu para deixar um recado para você. Ela deixou na minha ficha."
);

const PLACEHOLDERS = [
  "Estou sentindo uma dor de cabeça forte...",
  "Preciso de orientação sobre meus sintomas...",
  "Gostaria de tirar uma dúvida de saúde...",
  "Estou preocupado(a) com algo...",
  "Quero conversar sobre como estou me sentindo...",
];

export default function Amelia() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [showPlaceholder, setShowPlaceholder] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("patients")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setPatientId(data?.id ?? null));
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Cycle placeholder text
  useEffect(() => {
    if (isFocused || input || messages.length > 0) return;
    const interval = setInterval(() => {
      setShowPlaceholder(false);
      setTimeout(() => {
        setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDERS.length);
        setShowPlaceholder(true);
      }, 400);
    }, 3000);
    return () => clearInterval(interval);
  }, [isFocused, input, messages.length]);

  const streamChat = useCallback(
    async (allMessages: Msg[]) => {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        toast({ title: "Sessão expirada", description: "Faça login novamente.", variant: "destructive" });
        throw new Error("No session");
      }
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ messages: allMessages }),
      });

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) {
          toast({ title: "Aguarde um momento", description: "Muitas mensagens, tente novamente em instantes.", variant: "destructive" });
        }
        throw new Error("Stream failed");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantSoFar = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") break;
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantSoFar += content;
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
                }
                return [...prev, { role: "assistant", content: assistantSoFar }];
              });
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
    },
    []
  );

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    const userMsg: Msg = { role: "user", content: text };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setIsLoading(true);

    try {
      await streamChat(updated);
    } catch {
      toast({ title: "Erro", description: "Não foi possível enviar a mensagem.", variant: "destructive" });
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleFinish = async () => {
    if (!patientId || messages.length < 2) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.functions.invoke("amelia-summarize", {
        body: { messages, patient_id: patientId },
      });
      if (error) throw error;
      setIsFinished(true);
      toast({ title: "Registro salvo", description: "O resumo foi anexado à sua ficha." });
    } catch {
      toast({ title: "Erro", description: "Não foi possível salvar o registro.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const letterVariants = {
    initial: { opacity: 0, filter: "blur(8px)", y: 6 },
    animate: {
      opacity: 0.5,
      filter: "blur(0px)",
      y: 0,
      transition: { opacity: { duration: 0.2 }, filter: { duration: 0.35 }, y: { type: "spring" as const, stiffness: 80, damping: 20 } },
    },
    exit: {
      opacity: 0,
      filter: "blur(8px)",
      y: -6,
      transition: { opacity: { duration: 0.15 }, filter: { duration: 0.25 }, y: { type: "spring" as const, stiffness: 80, damping: 20 } },
    },
  };

  const hasConversation = messages.length > 0;

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] md:h-screen max-w-3xl mx-auto">
      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {/* Empty state — centered intro */}
        {!hasConversation && (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 100, damping: 20 }}
              className="relative mb-6"
            >
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <Bot className="w-10 h-10 text-primary" />
              </div>
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center"
              >
                <Heart className="w-3 h-3 text-primary" />
              </motion.div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="font-serif text-2xl md:text-3xl font-bold text-foreground mb-2"
            >
              Olá, sou a Amélia
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="text-muted-foreground text-sm md:text-base max-w-sm leading-relaxed"
            >
              Assistente de acolhimento da Dra. Mayra. Estou aqui para ouvir você com carinho e atenção.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex flex-wrap justify-center gap-2 mt-6 max-w-md"
            >
              {["Estou com uma dor", "Preciso de orientação", "Quero tirar uma dúvida"].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setInput(suggestion);
                    inputRef.current?.focus();
                  }}
                  className="px-4 py-2 rounded-full border border-border bg-card text-xs text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                >
                  <Sparkles className="w-3 h-3 inline mr-1.5 opacity-50" />
                  {suggestion}
                </button>
              ))}
            </motion.div>
          </div>
        )}

        {/* Chat messages */}
        {hasConversation && (
          <div className="p-4 md:p-6 space-y-4">
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={cn("flex gap-3", msg.role === "user" ? "justify-end" : "justify-start")}
              >
                {msg.role === "assistant" && (
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "px-4 py-3 rounded-2xl max-w-[80%] text-sm",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-accent/60 border border-border rounded-bl-md"
                  )}
                >
                  {msg.role === "assistant" ? (
                    <div className="prose prose-sm prose-invert max-w-none [&>p]:mb-2 [&>p:last-child]:mb-0">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
                {msg.role === "user" && (
                  <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4 text-muted-foreground" />
                  </div>
                )}
              </motion.div>
            ))}

            {/* Typing indicator */}
            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
                <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-accent/60 border border-border flex items-center gap-1.5">
                  <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0 }} className="w-2 h-2 rounded-full bg-muted-foreground" />
                  <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0.2 }} className="w-2 h-2 rounded-full bg-muted-foreground" />
                  <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0.4 }} className="w-2 h-2 rounded-full bg-muted-foreground" />
                </div>
              </motion.div>
            )}

            {/* Finished state */}
            {isFinished && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-3 pt-4"
              >
                <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-primary shrink-0" />
                  <p className="text-sm font-medium text-primary">
                    Registro salvo na sua ficha com sucesso!
                  </p>
                </div>
                <div className="p-4 rounded-2xl border border-border bg-card">
                  <p className="text-sm text-muted-foreground mb-3">
                    Deseja enviar uma mensagem para a Dra. Mayra pelo WhatsApp?
                  </p>
                  <a
                    href={`https://wa.me/${WHATSAPP_NUMBER}?text=${WHATSAPP_MSG}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" className="gap-2 border-primary/40 text-primary hover:bg-primary/10">
                      <MessageSquare className="w-4 h-4" />
                      Enviar WhatsApp para Dra. Mayra
                    </Button>
                  </a>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>

      {/* Animated input area */}
      {!isFinished && (
        <div className="p-4 md:px-6 pb-6">
          {/* Finish button */}
          <AnimatePresence>
            {messages.length >= 4 && !isLoading && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-3 overflow-hidden"
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleFinish}
                  disabled={isSaving}
                  className="w-full gap-2 text-primary hover:bg-primary/10 border border-primary/20"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  Finalizar e salvar na minha ficha
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Chat input container */}
          <motion.div
            layout
            className="relative rounded-2xl border border-border bg-card overflow-hidden shadow-sm focus-within:border-primary/40 focus-within:shadow-md focus-within:shadow-primary/5 transition-shadow"
          >
            <div className="flex items-center gap-2 px-4 py-3">
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Bot className="w-3.5 h-3.5 text-primary" />
              </div>

              {/* Input with animated placeholder */}
              <div className="relative flex-1 min-w-0">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  rows={1}
                  className="w-full resize-none bg-transparent border-0 outline-none text-sm text-foreground placeholder:text-transparent py-1"
                  placeholder=" "
                />

                {/* Animated placeholder overlay */}
                {!input && !isFocused && !hasConversation && (
                  <div className="absolute inset-0 flex items-center pointer-events-none">
                    <AnimatePresence mode="wait">
                      {showPlaceholder && (
                        <motion.span
                          key={placeholderIndex}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          variants={{
                            initial: {},
                            animate: { transition: { staggerChildren: 0.02 } },
                            exit: { transition: { staggerChildren: 0.01, staggerDirection: -1 } },
                          }}
                          className="flex text-sm"
                        >
                          {PLACEHOLDERS[placeholderIndex].split("").map((char, i) => (
                            <motion.span key={i} variants={letterVariants} className="text-muted-foreground">
                              {char === " " ? "\u00A0" : char}
                            </motion.span>
                          ))}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* Simple placeholder when in conversation */}
                {!input && (isFocused || hasConversation) && (
                  <div className="absolute inset-0 flex items-center pointer-events-none">
                    <span className="text-sm text-muted-foreground/50">Digite sua mensagem...</span>
                  </div>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors",
                  input.trim()
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </motion.button>
            </div>
          </motion.div>

          <p className="text-[10px] text-muted-foreground/40 text-center mt-2">
            A Amélia não faz diagnósticos. Em caso de emergência, ligue 192 (SAMU).
          </p>
        </div>
      )}
    </div>
  );
}
