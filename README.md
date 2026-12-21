## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

## Architechture

# Arquitetura do Sistema de Rastreamento de Tarefas

A arquitetura do projeto é organizada em camadas bem definidas para evitar acoplamento excessivo e concentrar cada responsabilidade no seu devido lugar. Em vez de manter regras de negócio, cálculos temporais, acesso a banco de dados e controle de interface misturados em um único hook ou componente, o sistema separa **domínio**, **serviços/casos de uso**, **persistência**, **hooks de estado/coordenação** e **testes**.

---

## Visão Geral das Camadas e Árvore de Arquivos

```text
src/ — Raiz do código-fonte da aplicação
├── domain/ — Camada de domínio: modelos, tipos, constantes e cálculos puros sem dependência de React ou banco
│   ├── task.ts — Define os tipos e constantes do domínio de tarefas (como Task e TASK_STATUS)
│   ├── taskMapper.ts — Converte entidades/registros entre o modelo de domínio e a persistência
│   ├── taskTimer.ts — Regras e cálculos puros de tempo gasto, estado de execução e cronômetro
│   └── timelineCalculator.ts — Cálculos puros de linha do tempo, precisão e horário de encerramento
├── services/ — Camada de serviços: orquestração de casos de uso e ponte entre domínio, persistência e SO
│   ├── alarmSchedulerService.ts — Gerencia o canal Android (`task-alarms-v3`), som customizado (`TASK_ALARM_SOUND_NAME`) e o agendamento/sincronização de notificações (`syncTaskNotification`)
│   ├── taskService.ts — Casos de uso da sessão do dia, CRUD/atualizações de tarefas e contrato TaskPersistencePort
│   ├── alarmService.ts —
│   └── __tests__/ — Suítes de teste da camada de serviços
│       └── taskService.test.ts — Testes unitários/de caso de uso do taskService com repositório mockado
├── database/ — Camada de persistência: acesso concreto ao banco local (SQLite) e configurações
│   └── taskRepository.ts — Lê, salva e remove tarefas (TaskEntity) por data e gerencia configurações do dia
├── hooks/ — Camada de hooks: estado reativo, cronômetro, modais e coordenação da tela
│   ├── useDayController.ts — Hook coordenador principal da tela do dia para uma selectedDate
│   ├── useDayModals.ts — Sub-hook especializado na visibilidade e seleção dos modais da tela do dia
│   ├── useTaskTimer.ts — Hook especializado na orquestração do cronômetro, exclusividade e callbacks de início/pausa
│   └── __tests__/ — Suítes de teste e helpers da camada de hooks
│       ├── renderTimerHook.tsx — Helper dedicado para montar o useTaskTimer com estado local de Task[] nos testes
│       ├── useDayController.test.tsx — Testes de integração do hook coordenador mockando taskService e useTaskTimer
│       └── useTaskTimer.test.tsx — Testes isolados do comportamento do cronômetro via renderTimerHook.tsx
├── components/ — Camada de apresentação e componentes reutilizáveis de UI/modais
│   ├── ConfirmDeleteModal/ — Modal de confirmação para o fluxo de exclusão de tarefas
│   ├── EndTimePickerModal/ — Modal para seleção do horário de encerramento ("HH:MM")
│   │   ├── EndTimePickerModal.tsx — Orquestra abertura, sincronização de horário e salvamento via TimeWheelPicker
│   │   └── EndTimePickerModal.styles.ts — Estilos do modal e do container do seletor de horário
│   ├── TaskModal/ — Modal de criação e edição de tarefas com seleção de estimativa em horas e minutos
│   │   ├── TaskModal.tsx — Gerencia campos da tarefa, conversão de minutos e atalhos rápidos (15, 30, 45, 60)
│   │   └── TaskModal.styles.ts — Estilos do bottom sheet, chips de atalho e container do seletor
│   └── TimeWheelPicker/ — Componente reutilizável de rolagem de horas e minutos (`react-native-timer-picker`)
│       └── TimeWheelPicker.tsx — Encapsula TimerPicker (horas/minutos, 1 min) e GestureHandlerRootView
├── test-utils/ — Utilitários compartilhados de teste para evitar duplicação de setup e dados fictícios
│   └── taskFactory.ts — Fábrica padronizada de objetos Task com valores padrão e overrides flexíveis
├── utils/ — Funções utilitárias transversais de formatação, data e sanitização numérica
│   ├── dateUtils.ts — Formatação e manipulação de datas
│   ├── numberUtils.ts — Sanitização numérica (ex.: sanitizeNonNegativeInt) para entradas e cálculos
│   └── timeUtils.ts — Formatação e conversão de minutos/horários ("HH:MM")
└── constants/ — Constantes globais de design system e tema
    ├── colors.ts — Paleta de cores da aplicação
    └── theme.ts — Tokens de espaçamento, tipografia, raios e elevações
├── plugins/ — Config plugins customizados do Expo executados no prebuild/EAS
│   └── withKeepAlarmSound.js — Gera `android/app/src/main/res/raw/keep.xml` (`tools:keep="@raw/alarm"`) para proteger o som contra o resource shrinker do Android
├── assets/ — Recursos estáticos empacotados no aplicativo
│   └── sounds/
│       └── alarm.mp3 — Áudio customizado do alarme referenciado no plugin `expo-notifications` (`app.json`)
├── app.json — Registra `expo-notifications` (`sounds`), `expo-build-properties` (`enableShrinkResourcesInReleaseBuilds: false`) e `./
plugins/withKeepAlarmSound`
└── eas.json — Perfis de build (`preview` configurado para gerar APK interno)

# Contexto do Projeto e Diretrizes de Trabalho

## 1. Objetivo Atual

Estamos refatorando um hook de gerenciamento de tarefas diárias (`useDayTasks.ts`) e sua lógica de cronômetro para uma abordagem de **Clean Architecture** pragmática (separando conversão de dados, regras puras de domínio, hooks de estado/efeitos e persistência em SQLite), mantendo comportamento acumulativo de tempo (ex.: iniciar -> 5 min -> pausar = 5 min; iniciar novamente -> 10 min -> pausar = 15 min acumulados).

## 2. Regras Obrigatórias para Respostas e Código

- **Comentários em todo código gerado:** todo código que você gerar (arquivos, funções, testes, refatorações) deve conter comentários claros explicando o que está acontecendo e o porquê das decisões.
- **Respostas diretas e sem rodeios:** vá direto ao ponto, aponte inconsistências ou gargalos de arquitetura com clareza, e evite abstrações ou complexidade desnecessária.
- **Testabilidade:** sempre que criarmos ou alterarmos lógica pura ou utilitários, considere os testes unitários correspondentes (`__tests__/*.test.ts`) rodando com Jest (`npm test`).

## 3. Estado Atual da Arquitetura e Arquivos

- **`src/utils/numberUtils.ts`**: centraliza `sanitizeNonNegativeInt(value)`, garantindo inteiros >= 0 a partir de entradas externas/SQLite (`null`, `undefined`, `NaN`, `Infinity`, negativos, decimais). Coberto por testes em `src/utils/__tests__/numberUtils.test.ts`.
- **`src/domain/taskMapper.ts`**: faz apenas conversão/normalização de campos entre `TaskEntity` (SQLite) e `Task` (aplicação) via `mapEntityToTask` e `mapTaskToEntity`, **sem** calcular tempo decorrido de cronômetro. Coberto por testes em `src/domain/__tests__/taskMapper.test.ts`.
- **`src/domain/taskTimer.ts`**: contém funções puras e determinísticas de cronômetro recebendo `now` explicitamente (`getTotalElapsedSeconds`, `syncTaskTimer`, `startTaskTimer`, `pauseTaskTimer`, `toggleTaskTimer`). O fluxo acumulativo (5 min + 10 min = 15 min) já foi implementado e validado em `src/domain/__tests__/taskTimer.test.ts`.
- **Ambiente de testes**: `jest.config.js` configurado com `jest-expo`, mapeamento `@/` para `src/` e `testMatch` para `**/__tests__/**/*.test.[jt]s?(x)`. Todos os testes atuais estão passando.
- **`src/hooks/useDayTasks.ts`**: atualmente concentra carregamento inicial do SQLite, cronômetro, cálculos da linha do tempo, ações/persistência e estados de modais. Iniciamos a integração com `useTaskTimer` e callbacks de persistência (`onTaskStart` / `onTaskPause`), buscando deixar o hook mais enxuto e coeso.

## 4. Como Continuar

Quando eu colar algum arquivo ou pedir o próximo passo:

1. Analise o código com foco em responsabilidades, bugs potenciais e aderência ao fluxo acumulativo.
2. Entregue o código atualizado **sempre com comentários explicativos**.
3. Aponte ajustes necessários nos testes unitários sempre que uma assinatura ou regra mudar.
```
