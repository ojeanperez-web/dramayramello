import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { priceId } = await req.json();
    if (!priceId) throw new Error("priceId is required");

    // Allowlist of valid Stripe price IDs. Any other priceId from the client is rejected.
    const VALID_PRICE_IDS = new Set<string>([
      "price_1T3jOm44m5fEdcfkynBXFbrK", // Essencial
      "price_1T3j6D44m5fEdcfkdG5yPBbX", // Completo
      "price_1T3j8V44m5fEdcfk6geqNzim", // Cuidado Total
      "price_1T3jYl44m5fEdcfk5WNkPgA4", // Avulsa online
      "price_1T3jZk44m5fEdcfk3D7Njs4i", // Avulsa presencial
    ]);

    if (!VALID_PRICE_IDS.has(priceId)) {
      return new Response(JSON.stringify({ error: "Invalid priceId" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    const origin = req.headers.get("origin") || "https://dramayramello.lovable.app";

    // Guest checkout — no auth required
    const session = await stripe.checkout.sessions.create({
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "payment",
      // Boleto desativado: confirmação leva 1-3 dias úteis e quebra o acesso imediato.
      // Apenas métodos com confirmação instantânea.
      // Para incluir Pix, ative "Pix" em Stripe > Configurações de pagamento e
      // adicione "pix" à lista abaixo.
      payment_method_types: ["card"],
      allow_promotion_codes: true,
      success_url: `${origin}/cadastro?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/#programas`,
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
