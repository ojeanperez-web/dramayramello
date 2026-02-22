

# Formulario de Anamnese Completo para Pacientes

## Visao Geral

Quando o paciente acessar o dashboard pela primeira vez, sera redirecionado para um formulario de anamnese completo baseado em Medicina de Familia e Comunidade. Ao finalizar, um resumo e exibido, e uma analise por IA gera pontos de atencao e sugestoes de exames iniciais para a Dra. Mayra.

---

## Estrutura do Questionario (Multi-step Wizard)

O formulario sera dividido em 8 etapas para nao sobrecarregar o paciente:

**Etapa 1 - Dados Pessoais**
- Data de nascimento, genero, estado civil, profissao, endereco completo, telefone, CPF

**Etapa 2 - Queixa Principal e Historia da Doenca Atual**
- "Qual o principal motivo que te trouxe aqui?"
- Ha quanto tempo sente isso?
- Ja fez algum tratamento para isso?

**Etapa 3 - Antecedentes Pessoais**
- Doencas cronicas (diabetes, hipertensao, asma, depressao, etc.) - checkboxes
- Cirurgias anteriores
- Internacoes
- Uso de medicamentos contínuos (nome, dose, frequencia)
- Alergias (medicamentos, alimentos, outros)

**Etapa 4 - Antecedentes Familiares**
- Historico familiar: diabetes, hipertensao, cancer, doencas cardiacas, AVC, doencas mentais, etc. (checkboxes com campo de parentesco)

**Etapa 5 - Habitos de Vida**
- Tabagismo (sim/nao, frequencia)
- Etilismo (sim/nao, frequencia)
- Atividade fisica (tipo, frequencia)
- Alimentacao (descricao geral)
- Qualidade do sono (horas, dificuldades)
- Uso de substancias ilicitas

**Etapa 6 - Saude da Mulher / Saude do Homem**
- Condicional por genero
- Mulher: menarca, ciclo menstrual, gestacoes, metodo contraceptivo, ultimo preventivo, ultima mamografia
- Homem: PSA, queixas urinarias

**Etapa 7 - Saude Mental e Social**
- Como avalia sua saude mental (escala 1-5)
- Sentiu-se triste ou desanimado nas ultimas semanas?
- Perdeu interesse em atividades que gostava?
- Rede de apoio (familia, amigos)
- Situacao de moradia e renda

**Etapa 8 - Revisao de Sistemas**
- Sintomas por sistema (cardiovascular, respiratorio, gastrointestinal, musculoesqueletico, neurologico, etc.) - checkboxes rapidos

---

## Banco de Dados

### Nova tabela: `anamnesis`
| Coluna | Tipo | Descricao |
|--------|------|-----------|
| id | uuid PK | |
| patient_id | uuid FK -> patients | |
| responses | jsonb | Todas as respostas do formulario |
| ai_summary | text | Resumo gerado por IA |
| ai_attention_points | jsonb | Pontos de atencao identificados |
| ai_suggested_exams | jsonb | Sugestoes de exames |
| completed_at | timestamptz | Quando o paciente finalizou |
| created_at | timestamptz | |

**RLS:**
- Pacientes podem inserir e visualizar apenas a propria anamnese
- Admins podem visualizar todas

### Atualizacao na tabela `patients`
- Adicionar coluna `anamnesis_completed` (boolean, default false) para controle rapido

---

## Fluxo do Paciente

```text
Login -> Dashboard
           |
           v
  anamnesis_completed?
     /          \
   Sim          Nao
    |             |
Dashboard     Formulario de Anamnese (8 etapas)
 normal              |
                  Resumo das respostas
                      |
                  Envia para IA (edge function)
                      |
                  Exibe resumo + pontos de atencao
                      |
                  Salva tudo no banco
                      |
                  Redireciona ao Dashboard
```

---

## Edge Function: `analyze-anamnesis`

- Recebe as respostas completas da anamnese
- Usa Lovable AI (Gemini) com prompt especializado em MFC
- Retorna:
  - **Resumo clinico** estruturado
  - **Pontos de atencao** (ex: risco cardiovascular, rastreio de depressao)
  - **Sugestoes de exames iniciais** com justificativa

---

## Visao da Dra. Mayra (Admin)

Na pagina de detalhes do paciente (`/admin/pacientes/:id`):
- Nova aba/secao "Anamnese" mostrando:
  - Respostas completas do paciente
  - Resumo gerado por IA
  - Pontos de atencao destacados
  - Sugestoes de exames

---

## Arquivos a Criar/Modificar

| Arquivo | Acao |
|---------|------|
| `src/pages/paciente/Anamnese.tsx` | Novo - Wizard de 8 etapas com formulario completo |
| `src/pages/paciente/Dashboard.tsx` | Modificar - Verificar `anamnesis_completed` e redirecionar |
| `src/pages/admin/PacienteDetalhe.tsx` | Modificar - Adicionar secao de anamnese |
| `src/App.tsx` | Modificar - Adicionar rota `/paciente/anamnese` |
| `supabase/functions/analyze-anamnesis/index.ts` | Novo - Edge function com IA |
| Migration SQL | Nova tabela `anamnesis` + coluna em `patients` |

---

## Secao Tecnica

- O formulario usara `react-hook-form` + `zod` para validacao
- Cada etapa tera validacao individual antes de avancar
- Progress bar indicando etapa atual
- Animacoes com `framer-motion` entre etapas
- A edge function usara o modelo `google/gemini-3-flash-preview` com prompt em portugues especializado em Medicina de Familia
- O resumo final sera renderizado com cards visuais para pontos de atencao (verde/amarelo/vermelho) e sugestoes de exames

