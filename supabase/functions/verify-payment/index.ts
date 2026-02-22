import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    const { sessionId, linkUserId } = await req.json();
    if (!sessionId) throw new Error("sessionId is required");

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    // If linkUserId is provided, just associate payment with user
    if (linkUserId) {
      const { error } = await supabaseAdmin
        .from("payments")
        .update({ user_id: linkUserId })
        .eq("stripe_session_id", sessionId);

      // Also link to patient record
      const { data: patient } = await supabaseAdmin
        .from("patients")
        .select("id")
        .eq("user_id", linkUserId)
        .maybeSingle();

      if (patient) {
        await supabaseAdmin
          .from("payments")
          .update({ patient_id: patient.id })
          .eq("stripe_session_id", sessionId);
      }

      return new Response(JSON.stringify({ linked: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return new Response(JSON.stringify({ verified: false, error: "Payment not completed" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Get product info from line items
    const lineItems = await stripe.checkout.sessions.listLineItems(sessionId, { limit: 1 });
    const productName = lineItems.data[0]?.description || "Plano";
    const priceId = lineItems.data[0]?.price?.id || null;
    const customerEmail = session.customer_details?.email || null;

    // Insert payment record (upsert to avoid duplicates)
    await supabaseAdmin.from("payments").upsert({
      stripe_session_id: sessionId,
      stripe_customer_email: customerEmail,
      product_name: productName,
      price_id: priceId,
      amount_total: session.amount_total || 0,
      currency: session.currency || "brl",
      status: "paid",
    }, { onConflict: "stripe_session_id" });

    return new Response(JSON.stringify({
      verified: true,
      customerEmail,
      productName,
      priceId,
      amountTotal: session.amount_total,
      currency: session.currency,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ verified: false, error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
