import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Require an authenticated Supabase user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");

    const sbAuth = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: userData, error: userErr } = await sbAuth.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const { exam_id } = await req.json();
    if (!exam_id) throw new Error("exam_id is required");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Fetch exam
    const { data: exam, error: examError } = await supabase
      .from("exams")
      .select("*")
      .eq("id", exam_id)
      .single();
    if (examError || !exam) throw new Error("Exame não encontrado");

    // Authorization: caller must own the exam's patient record OR be admin
    const { data: patientOwner } = await supabase
      .from("patients")
      .select("user_id")
      .eq("id", exam.patient_id)
      .maybeSingle();

    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: userId, _role: "admin",
    });

    if (!patientOwner || (patientOwner.user_id !== userId && !isAdmin)) {
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch patient
    const { data: patient } = await supabase
      .from("patients")
      .select("full_name, date_of_birth, gender, comorbidities, allergies")
      .eq("id", exam.patient_id)
      .single();

    // Fetch latest anamnesis
    const { data: anamnesis } = await supabase
      .from("anamnesis")
      .select("responses, ai_summary")
      .eq("patient_id", exam.patient_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // Build context
    const patientContext = patient
      ? `Paciente: ${patient.full_name}, Gênero: ${patient.gender || "N/I"}, Data de nascimento: ${patient.date_of_birth || "N/I"}, Comorbidades: ${(patient.comorbidities || []).join(", ") || "Nenhuma"}, Alergias: ${(patient.allergies || []).join(", ") || "Nenhuma"}`
      : "Dados do paciente não disponíveis";

    const anamnesisContext = anamnesis?.ai_summary
      ? `\n\nResumo da anamnese recente:\n${anamnesis.ai_summary}`
      : "";

    const systemPrompt = `Você é a Amélia, IA clínica auxiliar da Dra. Mayra Mello (Medicina de Família e Comunidade).

Analise o exame enviado pelo paciente e retorne usando a ferramenta fornecida. Considere o contexto clínico completo.

1. PRÉ-ANÁLISE: Escreva uma análise preliminar baseada no tipo de exame e contexto do paciente. Seja objetiva e profissional. Destaque o que a Dra. deve observar ao interpretar o resultado.

2. PONTOS DE ATENÇÃO: Identifique alertas relevantes considerando o perfil do paciente. Classifique como:
   - "alto" (requer atenção prioritária)
   - "medio" (acompanhamento necessário)
   - "baixo" (observação rotineira)

3. SUGESTÕES DE CONDUTA: Sugira condutas clínicas iniciais, como exames complementares, encaminhamentos ou orientações, com justificativa.

Considere integralidade e longitudinalidade da MFC.`;

    const userPrompt = `Exame enviado: "${exam.exam_name}"
Arquivo: ${exam.file_name || "N/I"}

${patientContext}${anamnesisContext}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "analyze_exam",
              description: "Retorna a pré-análise estruturada do exame.",
              parameters: {
                type: "object",
                properties: {
                  pre_analysis: { type: "string", description: "Pré-análise textual do exame" },
                  attention_points: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        level: { type: "string", enum: ["alto", "medio", "baixo"] },
                        text: { type: "string" },
                      },
                      required: ["level", "text"],
                      additionalProperties: false,
                    },
                  },
                  suggested_conduct: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        action: { type: "string" },
                        reason: { type: "string" },
                      },
                      required: ["action", "reason"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["pre_analysis", "attention_points", "suggested_conduct"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "analyze_exam" } },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos insuficientes." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "Erro na análise de IA" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];

    let result = {
      pre_analysis: "Análise não disponível.",
      attention_points: [],
      suggested_conduct: [],
    };

    if (toolCall?.function?.arguments) {
      result = JSON.parse(toolCall.function.arguments);
    }

    // Save to database
    await supabase.from("exams").update({
      ai_pre_analysis: result.pre_analysis,
      ai_attention_points: result.attention_points,
      ai_suggested_conduct: result.suggested_conduct,
    }).eq("id", exam_id);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("analyze-exam error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
