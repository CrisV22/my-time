// src/services/__tests__/taskService.test.ts

// Funções do Jest para estruturar suítes, casos de teste, asserções e mocks.
import { describe, expect, it, jest } from "@jest/globals";

// Repositório base apenas para tipagem de métodos.
import { TaskEntity, taskRepository } from "@/database/taskRepository";

// Tipos e constantes de domínio da tarefa.
import { TASK_STATUS } from "@/domain/task";

// Casos de uso e porta de persistência sob teste.
import {
  TaskPersistencePort,
  addManualTaskExecutionTime,
  createDayTask,
  deleteDayTask,
  loadDaySession,
  persistDayTask,
  saveDayManualEndTime,
  updateDayTask,
} from "@/services/taskService";

// Factory compartilhada de tarefas de domínio para os testes.
import { createTask } from "@/test-utils/taskFactory";

/**
 * Cria um mock tipado de `TaskPersistencePort` com valores padrão seguros
 * para isolar o `taskService` do SQLite real durante os testes unitários.
 */
function createMockRepository(
  overrides: Partial<TaskPersistencePort> = {},
): TaskPersistencePort {
  return {
    getTasksByDate: jest
      .fn<typeof taskRepository.getTasksByDate>()
      .mockResolvedValue([]),
    saveTask: jest
      .fn<typeof taskRepository.saveTask>()
      .mockResolvedValue(undefined),
    deleteTask: jest
      .fn<typeof taskRepository.deleteTask>()
      .mockResolvedValue(undefined),
    getSetting: jest
      .fn<typeof taskRepository.getSetting>()
      .mockResolvedValue(""),
    saveSetting: jest
      .fn<typeof taskRepository.saveSetting>()
      .mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("taskService (casos de uso e persistência)", () => {
  describe("persistDayTask", () => {
    it("não chama saveTask quando date é vazia", async () => {
      const repo = createMockRepository();
      const task = createTask({ id: "task-1" });

      await persistDayTask("", task, TASK_STATUS.PENDING, repo);

      expect(repo.saveTask).not.toHaveBeenCalled();
    });

    it("converte Task para TaskEntity e salva no repositório da data informada", async () => {
      const repo = createMockRepository();
      const task = createTask({
        id: "task-1",
        title: "Estudar Jest",
        estimatedMinutes: 40,
        executedMinutes: 10,
        executedSeconds: 600,
        isRunning: false,
        startedAt: null,
      });

      await persistDayTask("2026-12-12", task, TASK_STATUS.IN_PROGRESS, repo);

      expect(repo.saveTask).toHaveBeenCalledTimes(1);
      expect(repo.saveTask).toHaveBeenCalledWith({
        id: "task-1",
        date: "2026-12-12",
        title: "Estudar Jest",
        estimated_minutes: 40,
        executed_minutes: 10,
        executed_seconds: 600,
        overdue_minutes: 0,
        status: TASK_STATUS.IN_PROGRESS,
        started_at: null,
      });
    });
  });

  describe("loadDaySession", () => {
    it("retorna sessão vazia com firstTaskTime null quando não há tarefas no dia", async () => {
      const repo = createMockRepository({
        getTasksByDate: jest
          .fn<typeof taskRepository.getTasksByDate>()
          .mockResolvedValue([]),
        getSetting: jest
          .fn<typeof taskRepository.getSetting>()
          .mockResolvedValueOnce("21:30"),
      });

      const session = await loadDaySession(
        "2026-12-12",
        1_700_000_000_000,
        repo,
      );

      expect(session).toEqual({
        tasks: [],
        manualEndTime: "21:30",
        firstTaskTime: null,
      });
      // Sem tarefas no dia, não deve buscar `firstTaskTime_${date}`.
      expect(repo.getSetting).toHaveBeenCalledTimes(1);
      expect(repo.getSetting).toHaveBeenCalledWith("manualEndTime", "22:00");
    });

    it("sincroniza e persiste tarefa em execução ao carregar e resolve firstTaskTime com fallback '08:00'", async () => {
      const startedAt = 1_700_000_000_000;
      const nowMs = startedAt + 35_000; // +35s após início

      const runningEntity: TaskEntity = {
        id: "task-running",
        date: "2026-12-12",
        title: "Tarefa rodando",
        estimated_minutes: 30,
        executed_minutes: 0,
        executed_seconds: 0,
        overdue_minutes: 0,
        status: TASK_STATUS.IN_PROGRESS,
        started_at: startedAt,
      };

      const getSettingMock = jest
        .fn<typeof taskRepository.getSetting>()
        .mockResolvedValueOnce("22:00") // manualEndTime
        .mockResolvedValueOnce(""); // firstTaskTime vazio -> fallback "08:00"

      const repo = createMockRepository({
        getTasksByDate: jest
          .fn<typeof taskRepository.getTasksByDate>()
          .mockResolvedValue([runningEntity]),
        getSetting: getSettingMock,
      });

      const session = await loadDaySession("2026-12-12", nowMs, repo);

      expect(session.firstTaskTime).toBe("08:00");
      expect(session.tasks).toHaveLength(1);
      expect(session.tasks[0]).toMatchObject({
        id: "task-running",
        isRunning: true,
        startedAt,
        executedSeconds: 35,
        executedMinutes: 0,
      });

      // Tarefa em execução deve ser persistida sincronizada no repositório.
      expect(repo.saveTask).toHaveBeenCalledTimes(1);
      expect(repo.saveTask).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "task-running",
          date: "2026-12-12",
          executed_seconds: 35,
          status: TASK_STATUS.IN_PROGRESS,
        }),
      );
    });
  });

  describe("saveDayManualEndTime", () => {
    it("salva manualEndTime nas configurações", async () => {
      const repo = createMockRepository();

      await saveDayManualEndTime("23:15", repo);

      expect(repo.saveSetting).toHaveBeenCalledTimes(1);
      expect(repo.saveSetting).toHaveBeenCalledWith("manualEndTime", "23:15");
    });
  });

  describe("createDayTask", () => {
    it("define e persiste firstTaskTime quando é a primeira tarefa do dia", async () => {
      const repo = createMockRepository();
      const fakeNow = new Date(2026, 11, 12, 8, 5, 0); // 08:05 local

      const result = await createDayTask(
        {
          date: "2026-12-12",
          existingTasksCount: 0,
          title: "Primeira tarefa",
          estimatedMinutes: 25,
          notes: "Nota inicial",
          now: fakeNow,
        },
        repo,
      );

      expect(result.firstTaskTime).toBe("08:05");
      expect(result.task).toEqual({
        id: fakeNow.getTime().toString(),
        title: "Primeira tarefa",
        estimatedMinutes: 25,
        executedMinutes: 0,
        executedSeconds: 0,
        notes: "Nota inicial",
        isRunning: false,
        startedAt: null,
      });

      expect(repo.saveSetting).toHaveBeenCalledWith(
        "firstTaskTime_2026-12-12",
        "08:05",
      );
      expect(repo.saveTask).toHaveBeenCalledTimes(1);
      expect(repo.saveTask).toHaveBeenCalledWith(
        expect.objectContaining({
          id: fakeNow.getTime().toString(),
          date: "2026-12-12",
          status: TASK_STATUS.PENDING,
        }),
      );
    });

    it("não sobrescreve firstTaskTime quando já existem tarefas no dia", async () => {
      const repo = createMockRepository();
      const fakeNow = new Date(2026, 11, 12, 10, 30, 0);

      const result = await createDayTask(
        {
          date: "2026-12-12",
          existingTasksCount: 2,
          title: "Terceira tarefa",
          estimatedMinutes: 15,
          now: fakeNow,
        },
        repo,
      );

      expect(result.firstTaskTime).toBeUndefined();
      expect(repo.saveSetting).not.toHaveBeenCalled();
      expect(repo.saveTask).toHaveBeenCalledTimes(1);
    });
  });

  describe("updateDayTask", () => {
    it("atualiza campos e salva com status IN_PROGRESS quando a tarefa está rodando", async () => {
      const repo = createMockRepository();
      const currentTask = createTask({
        id: "task-1",
        title: "Antigo",
        estimatedMinutes: 20,
        executedMinutes: 5,
        executedSeconds: 300,
        isRunning: true,
        startedAt: 1_700_000_000_000,
      });

      const updated = await updateDayTask(
        "2026-12-12",
        currentTask,
        {
          title: "Novo título",
          estimatedMinutes: 45,
          notes: "Atualizada",
        },
        repo,
      );

      expect(updated).toMatchObject({
        id: "task-1",
        title: "Novo título",
        estimatedMinutes: 45,
        notes: "Atualizada",
        isRunning: true,
      });
      expect(repo.saveTask).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "task-1",
          title: "Novo título",
          estimated_minutes: 45,
          status: TASK_STATUS.IN_PROGRESS,
        }),
      );
    });
  });

  describe("deleteDayTask", () => {
    it("limpa firstTaskTime quando não restam tarefas no dia", async () => {
      const repo = createMockRepository();

      const res = await deleteDayTask("2026-12-12", "task-1", 0, repo);

      expect(res.shouldClearFirstTaskTime).toBe(true);
      expect(repo.deleteTask).toHaveBeenCalledWith("task-1");
      expect(repo.saveSetting).toHaveBeenCalledWith(
        "firstTaskTime_2026-12-12",
        "",
      );
    });

    it("mantém firstTaskTime quando ainda restam tarefas no dia", async () => {
      const repo = createMockRepository();

      const res = await deleteDayTask("2026-12-12", "task-1", 1, repo);

      expect(res.shouldClearFirstTaskTime).toBe(false);
      expect(repo.deleteTask).toHaveBeenCalledWith("task-1");
      expect(repo.saveSetting).not.toHaveBeenCalled();
    });
  });

  describe("addManualTaskExecutionTime", () => {
    it("soma minutos manuais, atualiza executedSeconds e persiste como IN_PROGRESS", async () => {
      const repo = createMockRepository();
      const task = createTask({
        id: "task-1",
        executedMinutes: 10,
        executedSeconds: 600,
      });

      const updated = await addManualTaskExecutionTime(
        "2026-12-12",
        task,
        15,
        repo,
      );

      expect(updated.executedMinutes).toBe(25);
      expect(updated.executedSeconds).toBe(1500);
      expect(repo.saveTask).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "task-1",
          executed_minutes: 25,
          executed_seconds: 1500,
          status: TASK_STATUS.IN_PROGRESS,
        }),
      );
    });
  });
});
