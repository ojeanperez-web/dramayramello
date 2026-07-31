import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { corsHeaders } from "../_shared/credits.ts";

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
    const { token } = await req.json();
    if (!token) return json({ valid: false, reason: "missing" });

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: invite } = await supabaseAdmin
      .from("signup_invites")
      .select("id, email, product_name, expires_at, used_at")
      .eq("token", token)
      .maybeSingle();

    if (!invite) return json({ valid: false, reason: "not_found" });
    if (invite.used_at) return json({ valid: false, reason: "used" });
    if (new Date(invite.expires_at) < new Date()) return json({ valid: false, reason: "expired" });

    return json({
      valid: true,
      email: invite.email,
      productName: invite.product_name,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return json({ valid: false, error: msg }, 500);
  }
});