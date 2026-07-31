export interface CreditMapping {
  credits: Array<{ type: string; total: number }>;
  expiryMonths: number;
  source: string;
  label: string;
}

export const CREDIT_MAP: Record<string, CreditMapping> = {
  "price_1T3jOm44m5fEdcfkynBXFbrK": {
    credits: [{ type: "online", total: 2 }],
    expiryMonths: 12,
    source: "essencial",
    label: "Programa Essencial",
  },
  "price_1T3j6D44m5fEdcfkdG5yPBbX": {
    credits: [{ type: "online", total: 2 }, { type: "presencial", total: 2 }],
    expiryMonths: 12,
    source: "completo",
    label: "Programa Completo",
  },
  "price_1T3j8V44m5fEdcfk6geqNzim": {
    credits: [{ type: "online", total: 3 }, { type: "presencial", total: 3 }],
    expiryMonths: 12,
    source: "cuidado_total",
    label: "Programa Cuidado Total",
  },
  "price_1T3jYl44m5fEdcfk5WNkPgA4": {
    credits: [{ type: "online", total: 1 }],
    expiryMonths: 3,
    source: "avulsa_online",
    label: "Consulta Avulsa Online",
  },
  "price_1T3jZk44m5fEdcfk3D7Njs4i": {
    credits: [{ type: "presencial", total: 1 }],
    expiryMonths: 3,
    source: "avulsa_presencial",
    label: "Consulta Avulsa Presencial",
  },
};

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};