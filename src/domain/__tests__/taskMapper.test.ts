// Importa as funções de teste do Jest.
// `describe` agrupa testes relacionados; `it` define um cenário específico; `expect` verifica o resultado.
import { describe, expect, it } from "@jest/globals";

// Tipo que representa como a tarefa é salva/lida no banco de dados (SQLite).
import { TaskEntity } from "@/database/taskRepository";

// `Task` é o formato da tarefa usado pela aplicação/interface.
// `TASK_STATUS` reúne os estados possíveis da tarefa (ex: pendente, em andamento, concluída).
import { TASK_STATUS, Task } from "@/domain/task";

// Funções que convertem entre o formato do banco (`TaskEntity`) e o formato da aplicação (`Task`).
import { mapEntityToTask, mapTaskToEntity } from "@/domain/taskMapper";

// Grupo principal de testes para o módulo `taskMapper`.
describe("taskMapper", () => {
  // Testes focados em transformar dados vindos do banco (SQLite) -> formato da aplicação.
  describe("mapEntityToTask", () => {
    it("mapeia tarefa parada mantendo minutos/segundos e isRunning=false", () => {
      // Simula um registro vindo do banco de uma tarefa que já teve 25 min executados
      // (`executed_seconds: 1500`) e NÃO está rodando no momento (`started_at: null`).
      const entity: TaskEntity = {
        id: "task-1",
        date: "2026-12-11",
        title: "Estudar TypeScript",
        estimated_minutes: 50,
        executed_minutes: 25,
        executed_seconds: 1500,
        overdue_minutes: 0,
        status: TASK_STATUS.PENDING,
        started_at: null,
      };

      // Converte o registro do banco para o modelo `Task` usado na aplicação.
      const result = mapEntityToTask(entity);

      // Como a tarefa está parada, os 1500 segundos equivalem a 25 minutos
      // e `isRunning` fica `false`.
      const expected: Task = {
        id: "task-1",
        title: "Estudar TypeScript",
        estimatedMinutes: 50,
        executedMinutes: 25,
        executedSeconds: 1500,
        notes: "",
        isRunning: false,
        startedAt: null,
      };

      expect(result).toEqual(expected);
    });

    it("preserva segundos parciais (< 60s) sem perder fração de minuto", () => {
      // Cenário crítico: 25 segundos executados antes de pausar ou navegar.
      // `executedSeconds` deve ser 25 e `executedMinutes` derivado como 0.
      const entity: TaskEntity = {
        id: "task-1b",
        date: "2026-12-11",
        title: "Tarefa com menos de 1 minuto",
        estimated_minutes: 2,
        executed_minutes: 0,
        executed_seconds: 25,
        overdue_minutes: 0,
        status: TASK_STATUS.IN_PROGRESS,
        started_at: null,
      };

      const result = mapEntityToTask(entity);

      expect(result.executedSeconds).toBe(25);
      expect(result.executedMinutes).toBe(0);
    });

    it("usa fallback de executed_minutes * 60 quando executed_seconds não está presente", () => {
      // Garante retrocompatibilidade com registros legados sem a coluna `executed_seconds`.
      const legacyEntity: TaskEntity = {
        id: "task-1c",
        date: "2026-12-11",
        title: "Registro legado",
        estimated_minutes: 30,
        executed_minutes: 15,
        overdue_minutes: 0,
        status: TASK_STATUS.PENDING,
        started_at: null,
      };

      const result = mapEntityToTask(legacyEntity);

      expect(result.executedMinutes).toBe(15);
      expect(result.executedSeconds).toBe(900);
    });

    it("converte started_at preenchido mantendo isRunning=true e segundos base sem calcular tempo decorrido", () => {
      // Quando `started_at` tem um timestamp, o mapper apenas traduz esse campo
      // e marca `isRunning: true`, deixando o cálculo de tempo decorrido para `taskTimer.ts`.
      const startedAt = 1_700_000_000_000;

      const entity: TaskEntity = {
        id: "task-2",
        date: "2026-12-11",
        title: "Refatorar hook",
        estimated_minutes: 30,
        executed_minutes: 10,
        executed_seconds: 620,
        overdue_minutes: 0,
        status: TASK_STATUS.IN_PROGRESS,
        started_at: startedAt,
      };

      const result = mapEntityToTask(entity);

      // Garante que `isRunning` e `startedAt` são preservados e que `executedMinutes` /
      // `executedSeconds` refletem apenas os dados convertidos do banco.
      expect(result.isRunning).toBe(true);
      expect(result.startedAt).toBe(startedAt);
      expect(result.executedSeconds).toBe(620);
      expect(result.executedMinutes).toBe(10);
    });

    it("sanitiza valores negativos, decimais ou inválidos para inteiros >= 0", () => {
      // Simula valores negativos, inválidos (`NaN`, `Infinity`) e `started_at` indefinido
      // vindos de fontes externas. O cast `as unknown as TaskEntity` permite injetar
      // esses cenários no teste.
      const negativeEntity = {
        id: "task-3a",
        date: "2026-12-11",
        title: "Valores negativos e inválidos",
        estimated_minutes: -20,
        executed_minutes: Number.NaN,
        executed_seconds: -45,
        overdue_minutes: Number.POSITIVE_INFINITY,
        status: TASK_STATUS.PENDING,
        started_at: undefined,
      } as unknown as TaskEntity;

      const negativeResult = mapEntityToTask(negativeEntity);

      // Negativos, `NaN` e `Infinity` viram 0; `started_at` indefinido vira `null` e `isRunning` fica `false`.
      expect(negativeResult.estimatedMinutes).toBe(0);
      expect(negativeResult.executedMinutes).toBe(0);
      expect(negativeResult.executedSeconds).toBe(0);
      expect(negativeResult.startedAt).toBeNull();
      expect(negativeResult.isRunning).toBe(false);

      // Testa decimais positivos: `12.9` vira `12` e `425.7` segundos vira `425` (7 minutos).
      const decimalEntity = {
        id: "task-3b",
        date: "2026-12-11",
        title: "Valores decimais",
        estimated_minutes: 12.9,
        executed_minutes: 7.8,
        executed_seconds: 425.7,
        overdue_minutes: 0,
        status: TASK_STATUS.PENDING,
        started_at: null,
      } as unknown as TaskEntity;

      const decimalResult = mapEntityToTask(decimalEntity);

      expect(decimalResult.estimatedMinutes).toBe(12);
      expect(decimalResult.executedSeconds).toBe(425);
      expect(decimalResult.executedMinutes).toBe(7);
    });
  });

  // Testes focados no caminho inverso: dados da aplicação -> formato pronto para salvar no banco.
  describe("mapTaskToEntity", () => {
    it("calcula overdue_minutes quando o executado ultrapassa o estimado", () => {
      // Tarefa com estimativa de 30 min, mas que levou 45 min (2700s) -> 15 min de excesso (`overdue_minutes`).
      const task: Task = {
        id: "task-4",
        title: "Revisão de código",
        estimatedMinutes: 30,
        executedMinutes: 45,
        executedSeconds: 2700,
        isRunning: false,
        startedAt: null,
      };

      const entity = mapTaskToEntity(task, "2026-12-11", TASK_STATUS.COMPLETED);

      const expectedEntity: TaskEntity = {
        id: "task-4",
        date: "2026-12-11",
        title: "Revisão de código",
        estimated_minutes: 30,
        executed_minutes: 45,
        executed_seconds: 2700,
        overdue_minutes: 15,
        status: TASK_STATUS.COMPLETED,
        started_at: null,
      };

      expect(entity).toEqual(expectedEntity);
    });

    it("grava executed_seconds e deriva executed_minutes quando há segundos acumulados", () => {
      // Garante que frações de minuto (ex: 85s = 1m25s) são salvas em `executed_seconds`
      // com `executed_minutes` consistente (1).
      const task: Task = {
        id: "task-4b",
        title: "Sessão curta",
        estimatedMinutes: 5,
        executedMinutes: 0,
        executedSeconds: 85,
        isRunning: false,
        startedAt: null,
      };

      const entity = mapTaskToEntity(
        task,
        "2026-12-11",
        TASK_STATUS.IN_PROGRESS,
      );

      expect(entity.executed_seconds).toBe(85);
      expect(entity.executed_minutes).toBe(1);
    });

    it("mantém overdue_minutes em 0 quando não há excesso de tempo", () => {
      // Tarefa executou 20 min (1200s) de uma estimativa de 40 min: não houve atraso/estouro,
      // então `overdue_minutes` deve ser 0 e `started_at` deve ser preservado.
      const task: Task = {
        id: "task-5",
        title: "Leitura",
        estimatedMinutes: 40,
        executedMinutes: 20,
        executedSeconds: 1200,
        isRunning: true,
        startedAt: 1_700_000_000_000,
      };

      const entity = mapTaskToEntity(
        task,
        "2026-12-11",
        TASK_STATUS.IN_PROGRESS,
      );

      expect(entity.executed_seconds).toBe(1200);
      expect(entity.overdue_minutes).toBe(0);
      expect(entity.started_at).toBe(1_700_000_000_000);
    });
  });
});
