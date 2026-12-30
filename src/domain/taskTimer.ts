// src/domain/taskTimer.ts
import { Task } from "@/domain/task";
import { sanitizeNonNegativeInt } from "@/utils/numberUtils";

function getCurrentSegmentSeconds(task: Task, now: number): number {
  if (!task.isRunning || task.startedAt == null) {
    return 0;
  }

  return Math.max(0, Math.floor((now - task.startedAt) / 1000));
}

/**
 * Calcula o tempo total em segundos de uma tarefa no instante `now`:
 * - Se parada: retorna os segundos já acumulados (`executedSeconds` ou `executedMinutes * 60`).
 * - Se rodando: calcula os segundos decorridos desde `startedAt` até `now`
 *   (como `startedAt` já embute o histórico acumulado via `virtualStartedAt`,
 *   evita somar o histórico em duplicidade).
 */
export function getTotalElapsedSeconds(task: Task, now: number): number {
  const previousSeconds = sanitizeNonNegativeInt(
    task.executedSeconds ?? task.executedMinutes * 60,
  );

  if (!task.isRunning || task.startedAt == null) {
    return previousSeconds;
  }

  return getCurrentSegmentSeconds(task, now);
}

/**
 * Sincroniza `executedSeconds` e `executedMinutes` para exibição/estado em `now`
 * sem alterar `isRunning` nem `startedAt`.
 */
export function syncTaskTimer(task: Task, now: number): Task {
  if (!task.isRunning || task.startedAt == null) {
    const safeSeconds = sanitizeNonNegativeInt(
      task.executedSeconds ?? task.executedMinutes * 60,
    );

    return {
      ...task,
      isRunning: false,
      startedAt: null,
      executedSeconds: safeSeconds,
      executedMinutes: Math.floor(safeSeconds / 60),
    };
  }

  const totalSeconds = getTotalElapsedSeconds(task, now);

  return {
    ...task,
    isRunning: true,
    startedAt: task.startedAt,
    executedSeconds: totalSeconds,
    executedMinutes: Math.floor(totalSeconds / 60),
  };
}

/**
 * Inicia a contagem atual a partir de `now` usando `virtualStartedAt`
 * (`now - previousSeconds * 1000`) para embutir o histórico já acumulado
 * no timestamp de início, mantendo a consistência ao navegar ou reabrir a tela.
 */
export function startTaskTimer(task: Task, now: number): Task {
  if (task.isRunning && task.startedAt != null) {
    return syncTaskTimer(task, now);
  }

  const previousSeconds = sanitizeNonNegativeInt(
    task.executedSeconds ?? task.executedMinutes * 60,
  );
  const virtualStartedAt = now - previousSeconds * 1000;

  return {
    ...task,
    isRunning: true,
    startedAt: virtualStartedAt,
    executedSeconds: previousSeconds,
    executedMinutes: Math.floor(previousSeconds / 60),
  };
}

/**
 * Pausa a tarefa em `now`, consolidando o trecho decorrido desde `startedAt`
 * e limpando `startedAt`.
 */
export function pauseTaskTimer(task: Task, now: number): Task {
  if (!task.isRunning || task.startedAt == null) {
    return syncTaskTimer({ ...task, isRunning: false, startedAt: null }, now);
  }

  const totalSeconds = getTotalElapsedSeconds(task, now);

  return {
    ...task,
    isRunning: false,
    startedAt: null,
    executedSeconds: totalSeconds,
    executedMinutes: Math.floor(totalSeconds / 60),
  };
}

/**
 * Alterna entre iniciar e pausar o cronômetro da tarefa no instante `now`.
 */
export function toggleTaskTimer(task: Task, now: number): Task {
  return task.isRunning ? pauseTaskTimer(task, now) : startTaskTimer(task, now);
}
