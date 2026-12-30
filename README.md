## Apresentação

Seja bem-vindo
O MyTime app foi desenvolvido para te ajudar a organizar o seu dia-a-dia e ter mais tempo de fazer o que te faz feliz.

## Como rodar o projeto

Clonar o projeto: ```git clone https://github.com/CrisV22/my-time.git```

Baixar dependências do projeto: ```npm install```

Inicializar aplicação: ```npm start``` ou ```npx expo start```

    - Web: http://localhost:8081
    - Mobile: Baixar aplicativo do Expo Go e escanear o QRCode que vai apareceu no terminal.
    
Testes unitários e integrados: ```npm test```

## Arquitetura

```text
src/ — Raiz do código-fonte da aplicação
├── domain/ — Camada de domínio: modelos, tipos, constantes e cálculos puros sem dependência de React ou banco
│   ├── task.ts — Define os tipos e constantes do domínio de tarefas (como Task e TASK_STATUS)
│   ├── taskMapper.ts — Converte entidades/registros entre o modelo de domínio e a persistência
│   ├── taskTimer.ts — Regras e cálculos puros de tempo gasto, estado de execução e cronômetro
│   └── timelineCalculator.ts — Cálculos puros de linha do tempo, precisão e horário de encerramento
├── services/ — Camada de serviços: orquestração de casos de uso e ponte entre domínio e persistência
│   ├── taskService.ts — Casos de uso da sessão do dia, CRUD/atualizações de tarefas e contrato TaskPersistencePort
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
```
