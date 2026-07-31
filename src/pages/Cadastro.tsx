import { useState, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { CheckCircle, ShieldAlert, Clock } from "lucide-react";

export default function Cadastro() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [productName, setProductName] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const inviteToken = searchParams.get("invite");
  const [pendingBoleto, setPendingBoleto] = useState(false);

  useEffect(() => {
    if (inviteToken) {
      verifyInvite();
      return;
    }
    if (!sessionId) {
      setVerifying(false);
      return;
    }
    verifyPayment();
  }, [sessionId, inviteToken]);

  const verifyInvite = async () => {
    setVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke("verify-signup-invite", {
        body: { token: inviteToken },
      });
      if (error) throw error;
      if (data?.valid) {
        setPaymentVerified(true);
        setProductName(data.productName || "");
        if (data.email) setEmail(data.email);
      }
    } catch (err) {
      console.error("Invite verification failed:", err);
    } finally {
      setVerifying(false);
    }
  };

  const verifyPayment = async () => {
    setVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke("verify-payment", {
        body: { sessionId },
      });
      if (error) throw error;
      if (data?.verified) {
        setPaymentVerified(true);
        setProductName(data.productName || "");
        if (data.customerEmail) {
          setEmail(data.customerEmail);
        }
      } else if (data?.pending) {
        setPendingBoleto(true);
      }
    } catch (err) {
      console.error("Payment verification failed:", err);
    } finally {
      setVerifying(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data: signUpData, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, phone, stripe_session_id: sessionId },
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) {
      toast({
        title: "Erro no cadastro",
        description: error.message,
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    // Redeem invite (boleto compensado liberado manualmente pela admin)
    if (inviteToken) {
      try {
        await supabase.functions.invoke("redeem-signup-invite", {
          body: { token: inviteToken },
        });
      } catch (e) {
        console.error("Failed to redeem invite:", e);
      }
    }

    // Link payment to the new user
    if (sessionId && signUpData.user?.id) {
      try {
        await supabase.functions.invoke("verify-payment", {
          body: { sessionId, linkUserId: signUpData.user.id },
        });
      } catch (e) {
        console.error("Failed to link payment:", e);
      }
    }

    toast({
      title: "Cadastro realizado!",
      description: "Você já pode fazer login e acessar a plataforma.",
    });
    navigate("/login");
    setLoading(false);
  };

  const handleGoogleSignup = async () => {
    const { error } = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/paciente/dashboard`,
    });
    if (error) {
      toast({
        title: "Erro ao entrar com Google",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // No session_id — show message to pay first
  if (!sessionId && !inviteToken && !verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center"
        >
          <div className="bg-card rounded-2xl border border-border p-8 shadow-lg space-y-6">
            <ShieldAlert className="w-12 h-12 text-muted-foreground mx-auto" />
            <h2 className="font-serif text-2xl font-bold">Acesso mediante pagamento</h2>
            <p className="text-muted-foreground">
              Para criar sua conta, primeiro é necessário adquirir um dos nossos planos ou consultas.
            </p>
            <Button onClick={() => navigate("/#programas")} className="rounded-full w-full">
              Ver planos e consultas
            </Button>
            <p className="text-sm text-muted-foreground">
              Já tem conta?{" "}
              <Link to="/login" className="text-primary font-medium hover:underline">
                Entrar
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  // Verifying payment...
  if (verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground">Verificando seu pagamento...</p>
        </div>
      </div>
    );
  }

  // Payment not verified
  if (!paymentVerified) {
    if (pendingBoleto) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md text-center"
          >
            <div className="bg-card rounded-2xl border border-border p-8 shadow-lg space-y-6">
              <Clock className="w-12 h-12 text-primary mx-auto" />
              <h2 className="font-serif text-2xl font-bold">Boleto gerado</h2>
              <p className="text-muted-foreground">
                Pagamentos por boleto levam de 1 a 3 dias úteis para serem compensados.
                Assim que o pagamento for confirmado, enviaremos por e-mail o link para
                você criar sua conta e acessar a plataforma.
              </p>
              <Button onClick={() => navigate("/")} variant="outline" className="rounded-full w-full">
                Voltar ao início
              </Button>
            </div>
          </motion.div>
        </div>
      );
    }
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center"
        >
          <div className="bg-card rounded-2xl border border-border p-8 shadow-lg space-y-6">
            <ShieldAlert className="w-12 h-12 text-destructive mx-auto" />
            <h2 className="font-serif text-2xl font-bold">
              {inviteToken ? "Link inválido ou expirado" : "Pagamento não confirmado"}
            </h2>
            <p className="text-muted-foreground">
              {inviteToken
                ? "Este link de cadastro já foi utilizado ou expirou. Entre em contato conosco para receber um novo."
                : "Não conseguimos confirmar seu pagamento. Tente novamente ou entre em contato conosco."}
            </p>
            <Button onClick={() => navigate("/#programas")} variant="outline" className="rounded-full w-full">
              Tentar novamente
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="font-serif text-2xl font-semibold text-foreground">
            Dra. Mayra Mello
          </Link>
          <p className="text-muted-foreground mt-2">Crie sua conta de paciente</p>
        </div>

        {/* Payment confirmed badge */}
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 mb-6 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />
          <div>
            <p className="text-sm font-medium text-foreground">Pagamento confirmado!</p>
            <p className="text-xs text-muted-foreground">{productName}</p>
          </div>
        </div>

        <form onSubmit={handleSignup} className="bg-card rounded-2xl border border-border p-8 space-y-5 shadow-lg">
          <div className="space-y-2">
            <Label htmlFor="fullName">Nome completo</Label>
            <Input
              id="fullName"
              placeholder="Seu nome completo"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Telefone</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="(11) 99999-0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          <Button type="submit" className="w-full rounded-full" disabled={loading}>
            {loading ? "Cadastrando..." : "Criar conta"}
          </Button>

          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">ou</span>
            <Separator className="flex-1" />
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full rounded-full gap-2"
            onClick={handleGoogleSignup}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Cadastrar com Google
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Já tem conta?{" "}
            <Link to="/login" className="text-primary font-medium hover:underline">
              Entrar
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
