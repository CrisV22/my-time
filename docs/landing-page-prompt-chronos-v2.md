# Guia de Engenharia de Prompt e Arquitetura: Landing Page de Pré-Venda e Captura Beta com Recompensas Exclusivas (MyTime v2)

Este documento destina-se à equipe de desenvolvimento e instrução de Agentes de IA (como Cursor, V0.dev, Bolt.new ou Claude) para a criação de uma **Landing Page de Alta Conversão**, cujo objetivo primário é a captação de e-mails para o **Acesso Beta Fechado do MyTime**, oferecendo **Recompensas Exclusivas de Membros Fundadores**.

---

## 1. Prompt Mestre de Instrução para IA

```text
Atue como um Engenheiro de Software Senior e Specialist em Growth Marketing e Design de Interface (UI/UX).
Sua missão é criar uma Landing Page moderna, minimalista e altamente persuasiva para o produto "MyTime" — um aplicativo de gestão de tempo pessoal flexível.

OBJETIVO PRINCIPAL DA PÁGINA:
Capturar o e-mail de visitantes para a Lista de Espera VIP / Beta Fechado.

PROPOSTA DE VALOR CENTRAL:
"Gerencie seu tempo com flexibilidade total, reduza a ansiedade de prazos e recupere seu tempo livre sem a culpa do planejamento rígido."

OFERTA DE PRÉ-VENDA / BETA:
Quem cadastrar o e-mail hoje garantirá o selo de "Membro Fundador" e receberá recompensas exclusivas assim que a aplicação for lançada oficialmente.

REQUISITOS TÉCNICOS:
1. Desenvolva utilizando React, Next.js (App Router) e Tailwind CSS.
2. Utilize bibliotecas como `lucide-react` para ícones e `framer-motion` para animações sutis de entrada e hover.
3. Design 100% responsivo (Mobile-First), com suporte a Dark Mode nativo e estética minimalista pastel/suave para transmitir tranquilidade.
4. O formulário deve exigir APENAS o e-mail (mínima fricção) com feedback instantâneo de sucesso.
```

---

## 2. Estratégia de Conversão: O Mecanismo do "Membro Fundador"

Para maximizar a taxa de conversão da Landing Page, a página utiliza três pilares psicológicos de decisão:

1. **Fricção Mínima de Entrada:** Pedir apenas o e-mail do visitante (sem cadastro longo ou cartão de crédito).
2. **Recompensa por Antecipação (Founder Rewards):** O usuário percebe que entrar antes traz um valor tangível superior a esperar o lançamento oficial.
3. **Escassez Ética e Pertencimento:** Vagas limitadas para a primeira rodada de testes do PWA/Mobile (limitado a 50 vagas").

---

### Tabela de Recompensas por Nível de Engajamento

| Benefício de Pré-Venda                          | O que o Usuário Recebe no Lançamento                                             | Impacto na Conversão                    |
| :---------------------------------------------- | :------------------------------------------------------------------------------- | :-------------------------------------- |
| **Selo de Membro Fundador**                     | Badge permanente no perfil do app indicando que foi um dos primeiros apoiadores. | Sentimento de pertencimento e status.   |
| **Desconto Vitalício de Fundador**              | 50% de desconto perpétuo no plano Premium quando a IA for lançada.               | Ancoragem de valor financeiro real.     |
| **Templates Exclusivos de Rotina**              | Acesso antecipado a rotinas pré-configuradas para estudo, trabalho e lazer.      | Utilidade prática imediata.             |
| **Canal Direto de Feedback (Discord/WhatsApp)** | Canal exclusivo com os fundadores para sugerir e votar em novas funcionalidades. | Co-criação do produto com a comunidade. |

---

## 3. Arquitetura Detalhada da Landing Page (Seção por Seção)

### Seção 1: Hero Section (Dobra Principal)

- **Tagline Superior:** `✦ Vagas Abertas para o Beta Fechado do MyTime`
- **Título Principal:** _"Sua rotina não precisa ser uma prisão. Gerencie seu tempo com a flexibilidade que a vida real exige."_
- **Subtítulo:** _"Esqueça agendas rígidas que causam culpa. O MyTime adapta seu dia aos seus imprevistos em segundos."_
- **Formulário em 1 Clique:**
  - Campo de input: `Digite seu melhor e-mail...`
  - Botão de Ação (CTA): `Garantir Acesso Beta + Recompensas Exclusivas 🚀`
  - Microtexto de Confiança: `🔒 100% gratuito. Sem spam. Cancele quando quiser.`

### Seção 2: O Pacote de Recompensas do Membro Fundador

- **Título da Seção:** _"Por que se cadastrar na pré-venda hoje?"_
- **Cards Visuais de Benefícios:**
  1. 🏅 **Badge Fundador Vitalício:** Reconhecimento no app para sempre.
  2. 🎁 **3 Meses de IA Gratuitos:** Teste em primeira mão a criação de tarefas por voz.
  3. ⚡ **Acesso Prioritário ao PWA/Mobile:** Seja o primeiro a instalar o MyTime na tela inicial do seu celular.
  4. 🎯 **Voto no Roadmap:** Ajude a escolher quais recursos serão codificados a seguir.

### Seção 3: A Dor Real vs. A Solução MyTime

- **O Problema (O que 76% das pessoas vivem):**
  - Colocar tarefas demais e desistir de metade no fim do dia.
  - Sentimento de culpa ao ver tarefas pendentes em vermelho no calendário.
  - Apps complexos demais que exigem mais tempo organizando do que fazendo.
- **A Solução MyTime:**
  - **Junte Tarefas com 1 Arraste:** Una atividades correlatas instantaneamente.
  - **Botão Transferir Sem Culpa:** Reprogramou o dia? Mova o tempo excedente com um clique.
  - **Linha do Tempo Visual Inteligente:** Saiba exatamente o horário real em que seu dia vai terminar.

### Seção 4: Demonstração Visual das Telas (UI Showcase)

- Exibição das telas mobile (_Home_, _Tarefas_, _Registrar Tempo_) em mockups de alta qualidade com pontos de destaque (_hotspots_) explicando as funções chave.

### Seção 5: Chamada Final de Conversão (CTA Footer)

- **Headline:** _"Não deixe sua rotina ser controlada pela correria constante."_
- **Ação:** Reiteração do campo de e-mail com destaque para os prêmios da pré-venda.
