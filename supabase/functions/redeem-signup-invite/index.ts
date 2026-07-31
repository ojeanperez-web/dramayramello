import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { CREDIT_MAP, corsHeaders } from "../_shared/credits.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Não autorizado" }, 401);
    const jwt = authHeader.replace("Bearer ", "");

    const sbAuth = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    );
    const { data: userData, error: userErr } = await sbAuth.auth.getUser(jwt);
    if (userErr || !userData?.user) return json({ error: "Não autorizado" }, 401);
    const user = userData.user;

    const { token } = await req.json();
    if (!token) return json({ error: "Token obrigatório" }, 400);

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: invite } = await supabaseAdmin
      .from("signup_invites")
      .select("*")
      .eq("token", token)
      .maybeSingle();

    if (!invite) return json({ error: "Convite inválido" }, 404);
    if (invite.used_at && invite.used_by !== user.id) {
      return json({ error: "Convite já utilizado" }, 409);
    }
    if (new Date(invite.expires_at) < new Date()) {
      return json({ error: "Convite expirado" }, 410);
    }

    // Ensure patient record exists (the signup trigger normally creates it)
    let { data: patient } = await supabaseAdmin
      .from("patients")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!patient) {
      const { data: created, error: patientErr } = await supabaseAdmin
        .from("patients")
        .insert({
          user_id: user.id,
          full_name: (user.user_metadata?.full_name as string) || user.email || "Paciente",
          email: user.email,
          phone: (user.user_metadata?.phone as string) || null,
        })
        .select("id")
        .single();
      if (patientErr) throw patientErr;
      patient = created;
    }

    // Link the related payment record, if any
    if (invite.payment_id) {
      await supabaseAdmin
        .from("payments")
        .update({ patient_id: patient!.id, user_id: user.id, status: "paid" })
        .eq("id", invite.payment_id);
    }

    const mapping = CREDIT_MAP[invite.price_id];
    if (mapping) {
      // Idempotency: don't duplicate credits for the same invite
      const { data: existing } = await supabaseAdmin
        .from("consultation_credits")
        .select("id")
        .eq("patient_id", patient!.id)
        .eq("source", mapping.source)
        .gte("created_at", new Date(Date.now() - 5 * 60 * 1000).toISOString())
        .limit(1);

      const alreadyRedeemed = invite.used_at && invite.used_by === user.id;

      if (!alreadyRedeemed && (!existing || existing.length === 0)) {
        const expiresAt = new Date();
        expiresAt.setMonth(expiresAt.getMonth() + mapping.expiryMonths);

        for (const credit of mapping.credits) {
          const { error: creditErr } = await supabaseAdmin
            .from("consultation_credits")
            .insert({
              patient_id: patient!.id,
              credit_type: credit.type,
              total: credit.total,
              used: 0,
              source: mapping.source,
              payment_id: invite.payment_id || null,
              expires_at: expiresAt.toISOString(),
            });
          if (creditErr) console.error("[REDEEM-INVITE] credit error:", creditErr.message);
        }
      }
    }

    await supabaseAdmin
      .from("signup_invites")
      .update({ used_at: new Date().toISOString(), used_by: user.id })
      .eq("id", invite.id);

    return json({ redeemed: true, productName: invite.product_name });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return json({ error: msg }, 500);
  }
});