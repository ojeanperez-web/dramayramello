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

  const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
    apiVersion: "2025-08-27.basil",
  });

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  const signature = req.headers.get("stripe-signature");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

  if (!signature || !webhookSecret) {
    console.error("[STRIPE-WEBHOOK] Missing signature or webhook secret");
    return new Response(JSON.stringify({ error: "Missing signature" }), { status: 400 });
  }

  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[STRIPE-WEBHOOK] Signature verification failed: ${msg}`);
    return new Response(JSON.stringify({ error: `Webhook signature verification failed: ${msg}` }), { status: 400 });
  }

  console.log(`[STRIPE-WEBHOOK] Received event: ${event.type} (${event.id})`);

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.payment_status !== "paid") {
          console.log("[STRIPE-WEBHOOK] Session not paid, skipping");
          break;
        }

        const sessionId = session.id;
        const customerEmail = session.customer_details?.email || null;

        // Get line items for product info
        const lineItems = await stripe.checkout.sessions.listLineItems(sessionId, { limit: 1 });
        const productName = lineItems.data[0]?.description || "Plano";
        const priceId = lineItems.data[0]?.price?.id || null;

        // Get coupon/discount info
        let couponCode: string | null = null;
        let discountAmount = 0;

        if (session.total_details?.amount_discount) {
          discountAmount = session.total_details.amount_discount;
        }

        if ((session as any).discounts?.length > 0 || session.discount) {
          try {
            const discount = session.discount;
            if (discount?.coupon) {
              couponCode = discount.coupon.name || discount.coupon.id || null;
            }
          } catch (e) {
            console.log("[STRIPE-WEBHOOK] Could not extract coupon info");
          }
        }

        console.log(`[STRIPE-WEBHOOK] Payment confirmed: ${productName} for ${customerEmail}${couponCode ? ` (coupon: ${couponCode})` : ""}`);

        // Upsert payment record
        const { error: paymentError } = await supabaseAdmin.from("payments").upsert({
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

        if (paymentError) {
          console.error(`[STRIPE-WEBHOOK] Payment insert error: ${paymentError.message}`);
        } else {
          console.log(`[STRIPE-WEBHOOK] Payment record saved for session ${sessionId}`);
        }

        // If customer email matches an existing patient, link them and create credits
        if (customerEmail) {
          const { data: patient } = await supabaseAdmin
            .from("patients")
            .select("id, user_id")
            .eq("email", customerEmail)
            .maybeSingle();

          if (patient) {
            // Link payment to patient
            await supabaseAdmin
              .from("payments")
              .update({ patient_id: patient.id, user_id: patient.user_id })
              .eq("stripe_session_id", sessionId);
            console.log(`[STRIPE-WEBHOOK] Linked payment to patient ${patient.id}`);

            // Get the payment record to link credits
            const { data: paymentRecord } = await supabaseAdmin
              .from("payments")
              .select("id")
              .eq("stripe_session_id", sessionId)
              .maybeSingle();

            const paymentDbId = paymentRecord?.id || null;

            // Create consultation credits based on price_id
            const creditMap: Record<string, { credits: Array<{ type: string; total: number }>; expiryMonths: number; source: string }> = {
              // Essencial — 2 online, 1 year
              "price_1T3jOm44m5fEdcfkynBXFbrK": {
                credits: [{ type: "online", total: 2 }],
                expiryMonths: 12,
                source: "essencial",
              },
              // Completo — 2 online + 2 presencial, 1 year
              "price_1T3j6D44m5fEdcfkdG5yPBbX": {
                credits: [{ type: "online", total: 2 }, { type: "presencial", total: 2 }],
                expiryMonths: 12,
                source: "completo",
              },
              // Cuidado Total — 3 online + 3 presencial, 1 year
              "price_1T3j8V44m5fEdcfk6geqNzim": {
                credits: [{ type: "online", total: 3 }, { type: "presencial", total: 3 }],
                expiryMonths: 12,
                source: "cuidado_total",
              },
              // Consulta avulsa online — 1 online, 3 months
              "price_1T3jYl44m5fEdcfk5WNkPgA4": {
                credits: [{ type: "online", total: 1 }],
                expiryMonths: 3,
                source: "avulsa_online",
              },
              // Consulta avulsa presencial — 1 presencial, 3 months
              "price_1T3jZk44m5fEdcfk3D7Njs4i": {
                credits: [{ type: "presencial", total: 1 }],
                expiryMonths: 3,
                source: "avulsa_presencial",
              },
            };

            const mapping = priceId ? creditMap[priceId] : null;
            if (mapping) {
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
                  console.error(`[STRIPE-WEBHOOK] Credit insert error: ${creditError.message}`);
                } else {
                  console.log(`[STRIPE-WEBHOOK] Created ${credit.total} ${credit.type} credits (${mapping.source}) for patient ${patient.id}`);
                }
              }
            } else {
              console.log(`[STRIPE-WEBHOOK] No credit mapping for price ${priceId}`);
            }
          }
        }

        break;
      }

      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        await supabaseAdmin
          .from("payments")
          .update({ status: "expired" })
          .eq("stripe_session_id", session.id);
        console.log(`[STRIPE-WEBHOOK] Session expired: ${session.id}`);
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntentId = charge.payment_intent as string;

        // Find checkout session by payment intent
        const sessions = await stripe.checkout.sessions.list({
          payment_intent: paymentIntentId,
          limit: 1,
        });

        if (sessions.data.length > 0) {
          await supabaseAdmin
            .from("payments")
            .update({ status: "refunded" })
            .eq("stripe_session_id", sessions.data[0].id);
          console.log(`[STRIPE-WEBHOOK] Payment refunded: ${sessions.data[0].id}`);
        }
        break;
      }

      default:
        console.log(`[STRIPE-WEBHOOK] Unhandled event type: ${event.type}`);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[STRIPE-WEBHOOK] Processing error: ${msg}`);
    return new Response(JSON.stringify({ error: msg }), { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { "Content-Type": "application/json" },
    status: 200,
  });
});
