// src/test-utils/taskFactory.ts

// Modelo de domínio que representa uma tarefa na aplicação.
import { Task } from "@/domain/task";

/**
 * Factory compartilhada de testes para instanciar objetos `Task` válidos
 * com valores padrão consistentes e sobrescritas pontuais via `overrides`.
 */
export function createTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-1",
    title: "Estudar Clean Architecture",
    estimatedMinutes: 60,
    executedMinutes: 0,
    executedSeconds: 0,
    notes: "",
    isRunning: false,
    startedAt: null,
    alarmTriggered: false,
    ...overrides,
  };
}
