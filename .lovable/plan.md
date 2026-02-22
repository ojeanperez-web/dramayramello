

# Plataforma Dra. Mayra Mello — "Cuidar é uma Arte"

Plataforma web completa para a Dra. Mayra Mello, médica de Família e Comunidade, com área pública, área do paciente e painel administrativo.

---

## Fase 1 — Design System & Landing Page

### Design System
- Implementar paleta de cores (terracota, sálvia, creme, tons escuros) como variáveis CSS
- Tipografia: Cormorant Garamond para títulos e DM Sans para corpo/UI
- Componentes base: botões (primary/ghost/danger), badges de programa, avatar por iniciais, modais com blur, toasts

### Landing Page (`/`) — Tema Claro
- **Nav fixo** com logo "Dra. Mayra Mello", links de âncora e botão "Agendar consulta"
- **Hero** com título "Medicina que cuida de toda a sua vida", subtítulo e métricas (15+ anos, 3 formações, ∞ cuidado)
- **Manifesto** — citação em destaque
- **O que é Medicina de Família** — 4 pilares em cards (Prevenção, Longitudinal, Familiar, Integralidade)
- **Preview da plataforma** — grid com 6 recursos
- **Perfil da Dra. Mayra** — foto profissional + linha do tempo de formação + bio + tags
- **Programas** — 3 cards de preço (Essencial R$1.260, Completo R$1.500, Premium R$1.680) + Família Integral
- **Como funciona** — 4 passos visuais
- **Quebra de objeções** — 4 cards com respostas a dúvidas comuns
- **CTA final** com fundo terracota
- **Footer** com links e redes sociais

---

## Fase 2 — Autenticação & Backend (Supabase)

### Autenticação
- Página de **Login** (`/login`) com toggle "Sou paciente" / "Sou a Dra. Mayra"
- Página de **Cadastro** (`/cadastro`) para novos pacientes
- Proteção de rotas: `/admin/*` apenas para role admin, `/paciente/*` para autenticados

### Banco de Dados (Supabase)
- Tabelas: users, patients, clinical_records, exams, appointments
- Políticas RLS para separar acesso paciente vs. admin
- Storage para upload de exames

---

## Fase 3 — Painel da Médica (`/admin/*`) — Tema Escuro

### Dashboard (`/admin/dashboard`)
- 4 cards de métricas: total pacientes, em programa, exames pendentes, consultas do mês
- Lista das últimas 5 fichas abertas
- Próximas 4 consultas agendadas

### Gestão de Pacientes (`/admin/pacientes`)
- Tabela com filtros (Todos, Em programa, Família, Avulsos)
- Modal de cadastro/edição com campos completos (nome, CPF, telefone, programa, alergias, comorbidades, etc.)
- Botões de editar e excluir com confirmação

### Ficha do Paciente (`/admin/pacientes/:id`)
- Header com avatar, dados principais, tags de programa/alergias
- Layout 2 colunas: dados pessoais à esquerda + timeline clínica à direita
- Modal para adicionar registros clínicos (consulta, exame, conduta, arteterapia, observação)
- Card de programa com barra de progresso de consultas

### Agenda Semanal (`/admin/agenda`)
- Sidebar com mini calendário + stats + lista de consultas
- Grade semanal (Seg-Sex, 8h-18h) com blocos coloridos por tipo
- Clique em bloco → painel lateral com detalhes e ações
- Clique em célula vazia → modal de nova consulta

### Exames (`/admin/exames`)
- Layout 3 colunas: fila de exames, viewer central, dados do paciente
- Formulário de análise com seletor de status clínico (Normal/Atenção/Urgente/Pendente)
- Campos: resumo para paciente, interpretação completa, CIDs
- Botão "Redigir & liberar diagnóstico"

---

## Fase 4 — Área do Paciente (`/paciente/*`) — Tema Escuro com Terracota

### Dashboard (`/paciente/dashboard`)
- Resumo do programa ativo, próximas consultas, exames recentes

### Agendamento (`/paciente/agendamento`)
- Wizard de 4 etapas com barra de progresso:
  1. **Tipo de consulta** — 6 cards (Avulsa R$350, Programa, Familiar, Arteterapia, Retorno R$250, Telemedicina R$280)
  2. **Data & Hora** — Calendário + slots de manhã/tarde
  3. **Confirmar** — Resumo + formulário de dados
  4. **Sucesso** — Confirmação com detalhes

### Exames (`/paciente/exames`)
- Zona de upload drag-and-drop (PDF, JPG, DICOM, DOC, XLSX)
- Grid de exames enviados com filtros e status
- Modal de diagnóstico completo para exames liberados (banner de status, tabela de resultados, interpretação)

### Histórico (`/paciente/historico`)
- Timeline de consultas e registros clínicos

---

## Notas Técnicas
- As fotos da Dra. Mayra serão usadas na seção de perfil da landing page
- Dados mock incluídos para desenvolvimento inicial
- Animações: fadeInUp nos carregamentos, transições suaves nos hovers
- Design responsivo em todas as páginas

