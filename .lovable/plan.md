

# Plano: Botao WhatsApp + Analise IA de Exames

## O que sera feito

Apos o paciente enviar um exame, duas coisas acontecem:

1. **Botao "Avisar a Dra. Mayra"** - abre o WhatsApp com uma mensagem pre-formatada informando que um novo exame foi enviado
2. **Analise automatica pela Amelia (IA)** - a IA faz uma pre-analise do exame (baseada no nome do exame + contexto do paciente) e salva pontos de atencao e sugestoes de conduta, visiveis no painel da Dra.

---

## Etapas

### 1. Migracoes no banco de dados

Adicionar 3 novas colunas na tabela `exams`:

- `ai_pre_analysis` (text) - resumo da pre-analise da IA
- `ai_attention_points` (jsonb) - pontos de atencao identificados
- `ai_suggested_conduct` (jsonb) - sugestoes de conduta

### 2. Nova Edge Function: `analyze-exam`

Uma funcao backend que recebe o `exam_id`, busca os dados do exame e do paciente (historico, anamnese, comorbidades), e envia para a IA (Gemini) gerar:

- Pre-analise textual
- Pontos de atencao com nivel de risco (alto/medio/baixo)
- Sugestoes de conduta clinica

Usa tool calling para retornar dados estruturados, similar ao `analyze-anamnesis` ja existente.

### 3. Frontend do Paciente (`src/pages/paciente/Exames.tsx`)

Apos o upload bem-sucedido:

- Chamar a edge function `analyze-exam` em background para cada exame enviado
- Exibir um **toast de sucesso** com um botao "Avisar a Dra. Mayra" que abre o WhatsApp (`https://wa.me/5519999959730?text=...`) com a mensagem:
  > "Ola Dra., [nome do paciente] por aqui. Acabei de subir um novo exame na plataforma. Qualquer coisa estou por aqui."
- O nome do paciente sera buscado da tabela `patients`

### 4. Frontend Admin (`src/pages/admin/Exames.tsx`)

Quando a Dra. selecionar um exame que ja possui pre-analise da IA:

- Exibir uma secao "Pre-analise Amelia" no painel de analise com:
  - Resumo da IA
  - Pontos de atencao com badges coloridas por nivel de risco
  - Sugestoes de conduta
- Os campos de interpretacao podem ser pre-preenchidos com a analise da IA para que a Dra. revise e ajuste

---

## Detalhes tecnicos

### Edge Function `analyze-exam`

```text
Entrada: { exam_id }
Processo:
  1. Busca exame (nome, arquivo)
  2. Busca paciente (nome, idade, genero, comorbidades, alergias)
  3. Busca anamnese mais recente (se existir)
  4. Envia para Gemini com prompt clinico
  5. Salva resultado nas colunas ai_* do exame
Saida: { pre_analysis, attention_points, suggested_conduct }
```

### Fluxo do usuario

```text
Paciente faz upload
    |
    +--> Exame salvo no banco (status: pendente)
    |
    +--> Edge function analyze-exam chamada em background
    |
    +--> Toast com botao WhatsApp aparece
    |
    +--> Dra. abre exame no admin e ve pre-analise da IA
```

### Configuracao necessaria

- Adicionar `[functions.analyze-exam]` com `verify_jwt = false` no config.toml
- Nenhuma nova secret necessaria (usa LOVABLE_API_KEY ja configurada)
