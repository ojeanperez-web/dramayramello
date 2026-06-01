import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2.57.2");
    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: userData, error: userErr } = await sb.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { responses } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `Você é uma IA clínica especializada em Medicina de Família e Comunidade (MFC), auxiliando a Dra. Mayra Mello.

Analise a anamnese completa do paciente e retorne usando a ferramenta fornecida. Considere:

1. RESUMO CLÍNICO: Escreva um resumo estruturado em português, destacando os achados mais relevantes. Seja objetivo e profissional.

2. PONTOS DE ATENÇÃO: Identifique riscos e alertas com base nos dados. Classifique cada ponto como:
   - "alto" (requer atenção imediata ou investigação urgente)
   - "medio" (merece acompanhamento próximo)
   - "baixo" (observação ou orientação)

3. SUGESTÕES DE EXAMES: Com base na anamnese, sugira exames iniciais pertinentes com justificativa clínica. Considere rastreamentos por idade/sexo e fatores de risco identificados.

Considere o contexto de MFC: integralidade, longitudinalidade, atenção centrada na pessoa e prevenção.`;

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
          { role: "user", content: `Anamnese completa do paciente:\n\n${JSON.stringify(responses, null, 2)}` },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "analyze_anamnesis",
              description: "Retorna a análise clínica estruturada da anamnese.",
              parameters: {
                type: "object",
                properties: {
                  summary: { type: "string", description: "Resumo clínico estruturado em português" },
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
                  suggested_exams: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        reason: { type: "string" },
                      },
                      required: ["name", "reason"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["summary", "attention_points", "suggested_exams"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "analyze_anamnesis" } },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns minutos." }), {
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
    
    if (toolCall?.function?.arguments) {
      const result = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fallback if no tool call
    return new Response(JSON.stringify({
      summary: aiData.choices?.[0]?.message?.content || "Análise não disponível.",
      attention_points: [],
      suggested_exams: [],
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("analyze-anamnesis error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
