Faz total sentido. Fluxo: boleto volta ao checkout; quando a Stripe avisar que compensou, você gera um link de convite no painel e envia ao paciente — esse link vale como pagamento confirmado e libera os créditos do plano escolhido.

## O que muda

### 1. Boleto de volta no checkout
`create-checkout` volta a aceitar `["card", "boleto"]`. O retorno para `/cadastro?session_id=...` com boleto não confirmado continua mostrando "Pagamento não confirmado" — mas agora com um texto correto: explica que boleto leva 1–3 dias úteis e que o acesso será enviado por e-mail após a compensação.

### 2. Nova tabela de convites (`signup_invites`)
Campos: `id`, `token` (aleatório, único), `email`, `price_id`, `product_name`, `payment_id` (opcional, vincula à venda), `created_by`, `expires_at` (7 dias), `used_at`, `used_by`.
RLS: só admins gerenciam; leitura/validação do token acontece por edge function com service role (nenhum acesso público direto à tabela).

### 3. Painel admin — botão "Gerar link de cadastro"
Em **Financeiro** (e também na lista de pagamentos pendentes): botão que abre um modal com
- e-mail do paciente,
- seleção do plano/consulta comprada (os 5 price IDs),
- opção de vincular a um pagamento existente.

Ao confirmar, chama a função `create-signup-invite`, que gera o token e devolve o link pronto:
`https://mayramello.com/cadastro?invite=TOKEN`
com botão de copiar. A lista de convites gerados aparece abaixo, mostrando status (ativo / usado / expirado).

### 4. Página de cadastro aceita convite
`Cadastro.tsx` passa a aceitar `?invite=TOKEN` além de `?session_id=...`:
- valida o token via `verify-signup-invite` (retorna e-mail e nome do produto);
- se válido, mostra o mesmo selo verde "Acesso liberado" com o produto e o e-mail pré-preenchido;
- após o signup, chama `redeem-signup-invite`, que (com service role) marca o convite como usado, garante o registro de paciente e **cria os créditos de consulta** usando o mesmo mapa de price_id → créditos já usado em `verify-payment` (2 online / 12 meses etc.).

### 5. Idempotência e segurança
- Token de uso único, expira em 7 dias, só admin cria (JWT verificado + `has_role(auth.uid(),'admin')`).
- Resgate idempotente: se já existirem créditos para o convite, não duplica.
- Se o e-mail do convite diferir do e-mail do cadastro, o convite ainda é resgatado pelo token (você controla o envio), mas fica registrado o `used_by`.

## Detalhes técnicos
- Migração: `signup_invites` + GRANTs (`authenticated` só SELECT para admin via policy; `service_role` ALL) + RLS.
- Novas edge functions: `create-signup-invite` (admin), `verify-signup-invite` (pública, só lê token), `redeem-signup-invite` (exige JWT do usuário recém-criado).
- O mapa price_id → créditos será extraído para um módulo compartilhado em `supabase/functions/_shared/credits.ts` para não duplicar lógica entre `verify-payment`, `stripe-webhook` e o resgate.
- Alternativa futura (não neste escopo): tratar `checkout.session.async_payment_succeeded` no webhook para automatizar tudo sem link manual.
