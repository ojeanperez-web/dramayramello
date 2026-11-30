# Dra. Mayra Mello: two ways of looking at care

A Family Medicine platform designed around one idea: **the same person needs to be welcomed and understood at the same time.**

The patient sees a warm, calm space that listens. The doctor sees a clear, objective workspace that supports decisions. Same data, same person, two views, each built for what that side actually needs.

**Live app:** https://dramayramello.lovable.app

> 🇧🇷 [Resumo em português](#resumo-em-português) no final.

---

## Why this exists

A patient often arrives fragile. Long forms, medical jargon and raw AI output can make that worse. A doctor, on the other hand, needs organized information fast to decide well.

Most health software picks one side. This project tries to hold both:

| | Patient (welcoming view) | Doctor (technical view) |
|---|---|---|
| **Feeling** | Being heard, feeling safe | Having clarity to decide |
| **Visual** | Warm terracotta and cream, rounded type, soft motion | Clean background, information in cards |
| **Anamnesis** | Answers in short steps and can review them | Sees answers plus an AI clinical summary |
| **AI** | Amélia welcomes and guides | Summary, attention points, suggested exams |

In Family Medicine, caring means listening and knowing at the same time. The platform separates those two moments without separating them from the person.

## Design decisions (the "why" behind the code)

**For the patient**
- **8 short anamnesis steps** (personal data, main complaint, personal history, family history, lifestyle, mental health, gender health, systems review). A life story is told little by little, without overload.
- **No income questions.** We removed family income from the form: too sensitive for an online setting, and not needed for the first consultation.
- **No exposed diagnoses.** The AI clinical summary is never shown in the patient interface, to avoid anxiety and misinterpretation. The patient only sees their own answers.
- **Amélia, the assistant.** Welcomes questions, explains, and points to the next step. She is instructed never to replace the consultation.
- **A simple path:** choose a plan, pay, sign up, book. Patients who pay by boleto receive a signup link as soon as the payment clears, so nobody gets lost waiting.
- **First-person, human language** ("Sou uma Médica de Família..."), no jargon.

**For the doctor**
- **Automatic clinical summary** at the end of the anamnesis: structured summary, attention points and suggested exams.
- **Exam pre-analysis:** uploaded exams arrive with an initial reading.
- **Full management:** schedule, patients, credits, finances and signup-link generation.

## Security and privacy

- Row-level security on every patient table: each patient can only access their own records.
- The doctor's area is restricted to the admin role, with a policy that blocks role self-escalation.
- Exam files live in private storage buckets.
- Signup is invite-based after payment confirmation (single-use invite links).
- Secrets (Stripe, service keys, AI gateway) live only in server-side environment variables. The `.env` in the frontend holds only the public Supabase key.

## Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, shadcn/ui
- **Backend:** Supabase (Postgres with RLS, Auth, Storage, Edge Functions on Deno)
- **Payments:** Stripe Checkout (card and boleto) with webhook verification
- **AI:** LLM calls through server-side Edge Functions only (never from the browser)
- Built with [Lovable](https://lovable.dev); code in English, interface in Brazilian Portuguese

## Project structure

```text
src/
  pages/paciente/      patient area: dashboard, anamnesis, exams, booking, history, Amélia
  pages/admin/         doctor area: dashboard, patients, schedule, exams, credits, finances
  components/anamnese/ the 8 anamnesis steps
  components/admin/    clinical record, patient modal, signup invites
supabase/
  functions/           amelia-chat, amelia-summarize, analyze-anamnesis, analyze-exam,
                       create-checkout, stripe-webhook, verify-payment, signup invites
  migrations/          database schema and access policies
```

## Running locally

```sh
git clone https://github.com/ojeanperez-web/dramayramello.git
cd dramayramello
npm install
npm run dev
```

You will need your own Supabase project (apply the migrations in `supabase/migrations`) and, for payments and AI, your own Stripe keys and LLM provider configured as Edge Function secrets.

## Roadmap

- Move AI-generated fields (clinical summary, exam pre-analysis) to a doctor-only table, so the "summary only for the doctor" rule is enforced by the database and not only by the interface
- Extract a **generic, unbranded template**: a stepwise anamnesis with patient and professional views, ready for small clinics to adapt
- English translation of the interface
- Tests for access policies

Contributions, questions and ideas are welcome. Open an issue.

## Author

Built by **Jeân Carlos Perez** ([@ojeanperez](https://instagram.com/ojeanperez)), communications professional and no-code builder in Campinas, Brazil, together with Dra. Mayra Mello, Family and Community Physician.

## License

MIT. See [LICENSE](LICENSE).

---

## Resumo em português

Plataforma de Medicina de Família pensada com **dois olhares sobre a mesma pessoa**: o acolhedor, voltado ao paciente, e o técnico, voltado à médica.

O paciente encontra um visual quente, linguagem humana, uma anamnese em 8 etapas curtas, nenhuma pergunta sobre renda e a Amélia, uma assistente que acolhe sem substituir a consulta. O resumo clínico gerado pela IA não aparece para ele, evitando ansiedade e interpretações erradas.

A médica encontra um ambiente claro e objetivo: resumo clínico automático, pontos de atenção, sugestão de exames, pré-análise dos exames enviados e gestão completa de agenda, pacientes, créditos e financeiro.

O mesmo cuidado, dois jeitos de olhar: um que acolhe a pessoa, outro que sustenta a decisão médica.
