import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SUMMARY_PROMPT = `Você é a Amélia, assistente virtual da Dra. Mayra Mello.
A seguir está a transcrição completa de uma conversa de acolhimento com um paciente.

Compile um RESUMO CLÍNICO estruturado contendo:

1. **Queixa Principal**: O que o paciente relatou como motivo do contato
2. **Sintomas Relatados**: Lista dos sintomas mencionados, com duração e intensidade quando informados
3. **Medidas já tomadas**: O que o paciente já fez sobre o problema
4. **Condições relevantes**: Comorbidades ou informações de saúde mencionadas
5. **Avaliação de Urgência**: Classifique como BAIXA, MODERADA ou ALTA baseado nos relatos
6. **Observações**: Qualquer informação adicional relevante para a médica

Seja objetiva, clara e profissional. O resumo será lido pela médica.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const sbAuth = createClient(supabaseUrl, supabaseAnonKey);
    const { data: userData, error: userErr } = await sbAuth.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const { messages, patient_id } = await req.json();
    if (!messages || !patient_id) {
      return new Response(
        JSON.stringify({ error: "Dados incompletos" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify the authenticated user owns this patient record (or is admin)
    const { data: patient } = await supabase
      .from("patients")
      .select("user_id")
      .eq("id", patient_id)
      .maybeSingle();

    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: userId, _role: "admin",
    });

    if (!patient || (patient.user_id !== userId && !isAdmin)) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build conversation transcript
    const transcript = messages
      .filter((m: any) => m.role !== "system")
      .map((m: any) => `${m.role === "user" ? "Paciente" : "Amélia"}: ${m.content}`)
      .join("\n\n");

    // Generate summary via AI
    const aiResponse = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: SUMMARY_PROMPT },
            { role: "user", content: transcript },
          ],
        }),
      }
    );

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI summary error:", aiResponse.status, errorText);
      throw new Error("Falha ao gerar resumo");
    }

    const aiData = await aiResponse.json();
    const summary =
      aiData.choices?.[0]?.message?.content || "Resumo não disponível";

    // Save to clinical_records
    const { error: insertError } = await supabase
      .from("clinical_records")
      .insert({
        patient_id,
        record_type: "amelia_atendimento",
        title: `Atendimento Amélia - ${new Date().toLocaleDateString("pt-BR")}`,
        content: summary,
      });

    if (insertError) {
      console.error("Insert error:", insertError);
      throw new Error("Falha ao salvar registro clínico");
    }

    return new Response(JSON.stringify({ success: true, summary }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("amelia-summarize error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
