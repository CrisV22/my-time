# Product Requirements Document (PRD) — MyTime MVP

## 1. Visão Geral do Produto & Declaração de Problema

### 1.1 Contexto e Justificativa

O **MyTime** é um aplicativo mobile de gerenciamento de tempo pessoal projetado sob a premissa da **flexibilidade e redução do estresse**.

Pesquisas de campo realizadas com 51 potenciais usuários revelaram um padrão claro de comportamento e dor no mercado de produtividade:

- **Abandono Massivo de Ferramentas:** Aproximadamente **74,5%** dos entrevistados não utilizam aplicativos de gestão de tempo ou abandonaram soluções existentes (como Trello, ClickUp ou Notion). Os principais motivos citados foram a complexidade de uso, a sobrecarga de configuração ("falta de tempo para usar um app de tempo") e a falta de constância.
- **Falta de Adaptabilidade à Rotina Real:** **76,5%** dos entrevistados descrevem sua rotina como _"Planejada, mas difícil de seguir"_ (31,4%), _"Correria constante"_ (25,5%) ou _"Sobrecarregada, sempre falta tempo"_ (19,6%). As ferramentas tradicionais assumem agendas rígidas que quebram ao primeiro imprevisto.
- **Ansiedade e Desistência:** Quando ocorrem sobrecargas de tarefas ou atrasos, a reação predominante dos usuários é desistir de metade das atividades, comprometer horas de sono ou acumular ansiedade por falhar no planejamento inicial.

### 1.2 Proposta de Valor

O MyTime resolve a desconexão entre o planejamento e a vida real oferecendo:

1. **Entrada e Edição Sem Fricção:** Criação rápida de tarefas e suporte a ações diretas na rotina diária.
2. **Replanejamento Flexível e Sem Culpa:** Funcionalidades intuitivas para transferir, reagendar e fundir tarefas atrasadas ou sobrepostas sem punição emocional.
3. **Emotional UX (Anti-Estresse):** Uma interface acolhedora com indicadores visuais de avanço, foco na precisão do tempo e momentos claros de encerramento do dia.

---

## 2. Personas de Usuário

### Persona 1: O Profissional Sobrecarregado

- **Perfil:** Analista, assistente ou profissional autônomo com rotina intensa e múltiplos compromissos concorrentes.
- **Dor:** Sente que o dia "atropela" o planejamento. Ao atrasar uma tarefa, perde o controle do restante do dia e abandona o acompanhamento.
- **Necessidade no App:** Reorganizar a rotina em poucos toques e visualizar o horário de término previsto de forma realista.

### Persona 2: O Neófito da Produtividade (Ex-Abandonador de Apps)

- **Perfil:** Estudante ou jovem profissional que deseja se organizar, mas tem aversão a sistemas complexos com excesso de campos, categorias e tags.
- **Dor:** Acha os aplicativos tradicionais burocráticos e cansativos.
- **Necessidade no App:** Simplicidade máxima, visualização agradável do calendário e a sensação de que o app trabalha a seu favor, reduzindo o esforço de digitação diária.

---

## 3. Especificação Funcional do MVP (Versão 1.0 Manual)

O MVP 100% manual foca na consolidação das mecânicas centrais de acompanhamento, edição e flexibilização de tempo, utilizando uma arquitetura visual mobile-first.

```
+-----------------------------------------------------------------------+
|                             MAPA DE TELAS                             |
+-----------------------------------------------------------------------+
|                                                                       |
|   [ Home / Calendário ] ----( Selecionar Dia )----> [ Dashboard Dia ]  |
|            |                                              |           |
|      ( Botão HOJE )                                 ( Ações Card )    |
|            |                                              |           |
|            +--------------------------------------------->+           |
|                                                           |           |
|                                                    +------+------+    |
|                                                    |             |    |
|                                              [ Modal Edit ] [ Modal Reg ]
+-----------------------------------------------------------------------+
```

### 3.1 Tela 1: Home & Navegação Temporal (`FTB_-_Home.jpeg`)

- **Header de Marca:** Exibição do título "MyTime" e da proposta de valor: _"Planeje e faça mais do que te faz feliz."_
- **Card de Atalho Diário ("HOJE"):** Exibe a data atual (ex: _"Terça, 03 de nov"_) com um botão de ação primário **[Planejar]** que direciona o usuário imediatamente para a visão de tarefas do dia corrente.
- **Calendário Mensal ("Escolha um dia"):**
  - Componente de grade mensal navegável com setas para alternar entre meses (ex: _Novembro 2026_).
  - Seleção interativa de qualquer dia do mês para definir objetivos, visualizar ou criar tarefas e configurar o horário de encerramento.
  - Indicador visual do dia selecionado (círculo destacado).

### 3.2 Tela 2: Dashboard Diário e Lista de Tarefas (`FTB_-_Tarefas.jpeg`)

- **Header de Data:** Botão de voltar e título com o dia da semana formatado (ex: _"Terça-feira, 03 de novembro"_).
- **Widgets Superiores de Desempenho:**
  - **Métrica de "Precisão do Tempo":** Exibe o percentual ou minutagem acumulada em relação ao previsto (ex: `0min de 0min`), ajudando o usuário a calibrar suas estimativas ao longo do tempo.
  - **Meta de Encerramento ("Finalizar às"):** Campo com ícone noturno (lua) e horário ajustável (ex: `22:30`) acompanhado de ícone de edição (lápis). Define o limite saudável da jornada diária.
- **Componente "Linha do Tempo do Dia":**
  - Barra de progresso visual segmentada por cores representando o estado cumulativo da rotina.
  - Marcadores de **Início** (ex: `14:25`) e **Previsão de término** (ex: `18:25`).
  - Legenda explicativa dos quatro estados de tempo:
    1. _Em aberto_ (Neutro/Cinza claro)
    2. _Planejado_ (Azul)
    3. _Executado_ (Verde)
    4. _Ultrapassado_ (Vermelho)
- **Lista Dinâmica de Cards de Tarefa:**
  - Card individual contendo: botão Play/Pause ou Check de status, Título da tarefa (ex: _"FTB"_, _"Missão Semear"_), indicador de tempo decorrido vs total (ex: `41min / 1h`), e barra de progresso individual.
  - **Menu de Ações Rápidas em cada Card:**
    - `+ Tempo`: Abre o modal para registrar incremento/decremento de minutos executados.
    - `Editar`: Abre o modal de edição de propriedades da tarefa.
    - `Transferir`: Permite mover a tarefa para outro dia ou backlog sem gerar sentimento de culpa.
    - `Excluir`: Remove a tarefa após confirmação.
    - Ícone de reordenação/opções.
- **Botão Flutuante de Adição (`+` FAB):** Posicionado no canto inferior direito para rápida inclusão de novas atividades no dia.

### 3.3 Modais de Interação Direta (`Editar` e `Registrar Execução`)

- **Modal "Editar Tarefa" (`FTB_-_Editar_Tarefa.jpeg`):**
  - Campo de texto para _Nome da Tarefa_.
  - Seletor de _Tempo Estimado_ com contador numérico `[-] 60 min [+]` e atalhos rápidos de um clique: **15**, **30**, **45**, **60** min.
  - Campo opcional de _Notas_ (detalhes ou lembretes).
  - Botão de confirmação **[Salvar alterações]**.
- **Modal "Registrar Execução" (`FTB_-_Registrar_ou_remover_tempo_de_execução.jpeg`):**
  - Exibição do nome da tarefa em foco.
  - Seletor rápido de minutos trabalhados `[-] 15 min [+]` com botões predefinidos (15, 30, 45, 60).
  - Botão de confirmação **[Registrar tempo]**.

### 3.4 Recursos Diferenciais do MVP Manual

#### A. Junção de Tarefas por Arraste (Drag & Drop Merge)

- **Mecânica:** O usuário pode clicar, segurar e arrastar o card de uma tarefa sobre o card de outra tarefa na lista.
- **Comportamento do Sistema:**
  - O sistema junta automaticamente os tempos estimados (ex: Tarefa A de 30min + Tarefa B de 45min = Nova Tarefa de 75min).
  - Os títulos e descrições/notas são concatenados (ex: _"Estudo de React"_ + _"Exercícios"_ -> _"Estudo de React + Exercícios"_).
  - Uma animação suave confirma a fusão e exibe um feedback temporário (_toast_) com opção de desfazer.

#### B. Recorrência de Tarefas (Rotina Base)

- **Mecânica:** Na criação ou edição de uma tarefa, o usuário pode definir o padrão de repetição:
  - _Frequências disponíveis:_ Apenas Hoje, Todo Dia, Dias Úteis (Seg-Sex), Fins de Semana ou Dias Específicos.
- **Comportamento do Sistema:** O aplicativo pré-popula os dias futuros no calendário automaticamente com as tarefas recorrentes, reduzindo em até 80% o tempo de digitação manual diária.

---

## 4. Histórias de Usuário (User Stories) & Critérios de Aceite

### US01: Acesso ao Planejamento Diário

**Como** usuário do MyTime,  
**Quero** selecionar o dia atual ou qualquer data no calendário,  
**Para que** eu possa visualizar e estruturar minhas atividades diárias sem complicações.

- **Critérios de Aceite:**
  - Dado que estou na tela Home, quando clico em "Planejar" no card HOJE, sou redirecionado para a lista de tarefas da data corrente.
  - Dado que navego pelo calendário mensal, quando clico em um dia específico, a tela de tarefas desse dia é aberta.

### US02: Registro e Edição Rápida de Tarefas

**Como** usuário com rotina dinâmica,  
**Quero** criar e editar tarefas utilizando botões predefinidos de tempo (15, 30, 45, 60 min),  
**Para que** eu gaste menos de 10 segundos configurando uma atividade.

- **Critérios de Aceite:**
  - Dado que abro o modal de edição de tarefa, quando clico no botão "30", o campo de tempo estimado é atualizado imediatamente para 30 min.
  - Dado que insiro um nome e clico em "Salvar alterações", a tarefa aparece na lista e a Linha do Tempo do Dia recalcula a previsão de término.

### US03: Fusão de Tarefas (Drag & Drop Merge)

**Como** usuário que precisa simplificar um dia sobrecarregado,  
**Quero** arrastar uma tarefa por cima de outra para combiná-las,  
**Para que** eu reduza o número de itens na minha lista e some o tempo planejado de forma prática.

- **Critérios de Aceite:**
  - Dado que seguro o card da Tarefa A e sobreponho à Tarefa B, o sistema destaca visualmente a zona de fusão.
  - Ao soltar o card, o tempo estimado é somado, as notas/títulos são unidos e a Tarefa A é removida da lista.

### US04: Reorganização sem Culpa (Transferir Tarefa)

**Como** usuário que enfrentou um imprevisto,  
**Quero** transferir uma tarefa atrasada ou não iniciada para outro dia com um clique,  
**Para que** minha linha do tempo permaneça limpa e eu não sinta ansiedade pelo atraso.

- **Critérios de Aceite:**
  - Dado que clico em "Transferir" em um card, o sistema exibe opções rápidas: _Amanhã_, _Próxima semana_ ou _Backlog_.
  - Ao confirmar, a tarefa é removida do dia atual e a barra de progresso "Ultrapassado" (vermelho) é reajustada.

---

## 5. Requisitos Não Funcionais (RNF) & Arquitetura Técnica

### 5.1 Stack de Desenvolvimento e Deploy

- **Framework Mobile:** React Native utilizando **Expo Go** (SDK atualizado).
- **Camada Web / PWA:** Suporte a compilação web nativa via `react-native-web` (`npx expo export --platform web`).
- **Hospedagem PWA:** Deploy em plataformas de borda com suporte a HTTPS estático (Vercel / Netlify / Firebase Hosting).
- **Armazenamento Local:** Persistência local no dispositivo via `AsyncStorage` / `MMKV` para garantir funcionamento offline no PWA e no mobile.

### 5.2 Diretrizes de UX/UI & Performance

- **Tempo de Carregamento:** Abertura da aplicação em menos de 1,5 segundos.
- **Responsividade:** Interface adaptável para telas de smartphones (iOS e Android) e exibição limpa em navegadores mobile (modo _standalone_ PWA).
- **Feedback Tátil (Haptics):** Micro-vibrações ao alternar o cronômetro, concluir tarefas ou realizar ações de Drag & Drop.

---

## 6. Roadmap de Evolução do Produto

| Versão               | Foco Principal                     | Funcionalidades Chave                                                                                                                                                                             |
| :------------------- | :--------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **v1.0 (Atual MVP)** | **Gestão Manual & Flexível (PWA)** | Calendário mensal, Linha do tempo dinâmica, Cards de tarefas com temporizador, Fusão por Drag & Drop, Recorrência básica e Ação de Transferir.                                                    |
| **v1.5**             | **Polish de PWA & Retenção**       | Notificações push locais de lembrete, temas visuais (Modo Noturno automático no horário de finalizar o dia), métricas de constância semanal.                                                      |
| **v2.0**             | **Automação por IA & Voz**         | **Voice-to-Task:** Criação de tarefas por gravação de áudio; **Replanejamento Inteligente por IA:** Sugestão automática de redistribuição de atrasos; Leitura passiva do Google Calendar (1-way). |

---

_Documentação gerada para integração no repositório de desenvolvimento (`docs/prd-MyTime-mvp.md`)._
