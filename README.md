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

src/
├── domain/ # Regras de negócio puras (TypeScript puro, 100% testável sem React)
│ ├── taskMapper.ts # Converte TaskEntity <-> Task e payloads de persistência
│ └── timelineCalculator.ts # Cálculos de totais, overdue, porcentagens e precisão (0-50, 51-79, 80-100)
├── services/ # Casos de uso / orquestração com o repositório (SQLite)
│ └── taskService.ts # Regras como "iniciar tarefa pausando a anterior", CRUD persistido, merge/transferência
├── hooks/ # Hooks pequenos e focados em estado de tela
│ ├── useTaskTimer.ts # Apenas o intervalo de 1s e controle de play/pause
│ ├── useDayModals.ts # Estados de abertura/fechamento e seleção dos 3 modais
│ └── useDayTasks.ts # Hook orquestrador (fachada fina que une dados, timer e modais para a tela)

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
