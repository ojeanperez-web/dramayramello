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

    // If linkUserId is provided, require a valid Supabase JWT and ensure
    // the caller can only link payments to their own user account.
    if (linkUserId) {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Não autorizado" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const token = authHeader.replace("Bearer ", "");
      const sbAuth = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      );
      const { data: userData, error: userErr } = await sbAuth.auth.getUser(token);
      if (userErr || !userData?.user) {
        return new Response(JSON.stringify({ error: "Não autorizado" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (userData.user.id !== linkUserId) {
        return new Response(JSON.stringify({ error: "Acesso negado" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Only link if Stripe session email matches the authenticated user's email.
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const sessionEmail = session.customer_details?.email?.toLowerCase() || null;
      const userEmail = userData.user.email?.toLowerCase() || null;
      if (!sessionEmail || !userEmail || sessionEmail !== userEmail) {
        return new Response(JSON.stringify({ error: "Sessão não corresponde ao usuário" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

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
      // Boleto: session stays "unpaid" until compensation (1-3 business days)
      const isPending =
        session.status === "open" ||
        session.payment_status === "unpaid";
      return new Response(JSON.stringify({
        verified: false,
        pending: isPending,
        error: "Payment not completed",
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Get product info from line items
    const lineItems = await stripe.checkout.sessions.listLineItems(sessionId, { limit: 1 });
    const productName = lineItems.data[0]?.description || "Plano";
    const priceId = lineItems.data[0]?.price?.id || null;
    const customerEmail = session.customer_details?.email || null;

    // Coupon / discount info
    let couponCode: string | null = null;
    let discountAmount = 0;
    if (session.total_details?.amount_discount) {
      discountAmount = session.total_details.amount_discount;
    }

    // Insert payment record (upsert to avoid duplicates)
    await supabaseAdmin.from("payments").upsert({
      stripe_session_id: sessionId,
      stripe_customer_email: customerEmail,
      product_name: productName,
      price_id: priceId,
      amount_total: session.amount_total || 0,
      currency: session.currency || "brl",
      status: "paid",
      coupon_code: couponCode,
      discount_amount: discountAmount,
    }, { onConflict: "stripe_session_id" });

    // Link to patient and create consultation credits (fallback in case webhook didn't fire,
    // e.g. for 100%-off coupons or when webhook is misconfigured)
    if (customerEmail) {
      const { data: patient } = await supabaseAdmin
        .from("patients")
        .select("id, user_id")
        .eq("email", customerEmail)
        .maybeSingle();

      if (patient) {
        await supabaseAdmin
          .from("payments")
          .update({ patient_id: patient.id, user_id: patient.user_id })
          .eq("stripe_session_id", sessionId);

        const { data: paymentRecord } = await supabaseAdmin
          .from("payments")
          .select("id")
          .eq("stripe_session_id", sessionId)
          .maybeSingle();

        const paymentDbId = paymentRecord?.id || null;

        const creditMap: Record<string, { credits: Array<{ type: string; total: number }>; expiryMonths: number; source: string }> = {
          "price_1T3jOm44m5fEdcfkynBXFbrK": { credits: [{ type: "online", total: 2 }], expiryMonths: 12, source: "essencial" },
          "price_1T3j6D44m5fEdcfkdG5yPBbX": { credits: [{ type: "online", total: 2 }, { type: "presencial", total: 2 }], expiryMonths: 12, source: "completo" },
          "price_1T3j8V44m5fEdcfk6geqNzim": { credits: [{ type: "online", total: 3 }, { type: "presencial", total: 3 }], expiryMonths: 12, source: "cuidado_total" },
          "price_1T3jYl44m5fEdcfk5WNkPgA4": { credits: [{ type: "online", total: 1 }], expiryMonths: 3, source: "avulsa_online" },
          "price_1T3jZk44m5fEdcfk3D7Njs4i": { credits: [{ type: "presencial", total: 1 }], expiryMonths: 3, source: "avulsa_presencial" },
        };

        const mapping = priceId ? creditMap[priceId] : null;
        if (mapping && paymentDbId) {
          // Idempotency: only create if no credits exist yet for this payment
          const { data: existing } = await supabaseAdmin
            .from("consultation_credits")
            .select("id")
            .eq("payment_id", paymentDbId)
            .limit(1);

          if (!existing || existing.length === 0) {
            const expiresAt = new Date();
            expiresAt.setMonth(expiresAt.getMonth() + mapping.expiryMonths);

            for (const credit of mapping.credits) {
              const { error: creditError } = await supabaseAdmin
                .from("consultation_credits")
                .insert({
                  patient_id: patient.id,
                  credit_type: credit.type,
                  total: credit.total,
                  used: 0,
                  source: mapping.source,
                  payment_id: paymentDbId,
                  expires_at: expiresAt.toISOString(),
                });
              if (creditError) {
                console.error(`[VERIFY-PAYMENT] Credit insert error: ${creditError.message}`);
              } else {
                console.log(`[VERIFY-PAYMENT] Created ${credit.total} ${credit.type} credits for patient ${patient.id}`);
              }
            }
          }
        }
      }
    }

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
