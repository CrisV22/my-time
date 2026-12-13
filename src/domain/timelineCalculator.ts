// src/domain/timelineCalculator.ts

// Modelo de domínio da tarefa usado para somar estimativas, execuções e excessos.
import { Task } from "@/domain/task";

// Utilitário puro para somar minutos a um horário no formato "HH:mm".
import { addMinutesToTime } from "@/utils/timeUtils";

/**
 * Resumo consolidado dos tempos e percentuais da linha do tempo do dia.
 */
export interface DayTimelineMetrics {
  totalEstimatedMinutes: number;
  totalExecutedMinutes: number;
  totalOverdueMinutes: number;
  timelineBaseMinutes: number;
  executedPercentage: number;
  overduePercentage: number;
  remainingMinutes: number;
  remainingPercentage: number;
}

/**
 * Resolve o horário de início efetivo do dia a partir da lista de tarefas
 * e do horário da primeira tarefa registrada (`firstTaskTime`).
 */
export function resolveDayStartTime(
  tasksCount: number,
  firstTaskTime: string | null,
): string {
  return tasksCount > 0 ? (firstTaskTime ?? "--:--") : "--:--";
}

/**
 * Calcula a previsão de término somando o total de minutos estimados ao `startTime`.
 * Retorna `"--:--"` quando não há horário inicial válido ou não há tarefas no dia.
 */
export function calculateDayEndTime(
  startTime: string,
  totalEstimatedMinutes: number,
  tasksCount: number,
): string {
  if (startTime === "--:--" || tasksCount === 0) {
    return "--:--";
  }

  return addMinutesToTime(startTime, totalEstimatedMinutes);
}

/**
 * Calcula os totais e percentuais da linha do tempo para o conjunto de tarefas do dia,
 * preservando exatamente as regras de soma, excesso (`overdue`) e base da barra.
 */
export function calculateDayTimelineMetrics(
  tasks: readonly Task[],
): DayTimelineMetrics {
  const totalEstimatedMinutes = tasks.reduce(
    (acc, t) => acc + (t.estimatedMinutes || 0),
    0,
  );

  const totalExecutedMinutes = tasks.reduce(
    (acc, t) => acc + (t.executedMinutes || 0),
    0,
  );

  const totalOverdueMinutes = tasks.reduce((acc, t) => {
    const overdue = (t.executedMinutes || 0) - (t.estimatedMinutes || 0);
    return acc + Math.max(0, overdue);
  }, 0);

  const timelineBaseMinutes = Math.max(
    totalEstimatedMinutes,
    totalExecutedMinutes,
  );

  const executedPercentage =
    timelineBaseMinutes > 0
      ? Math.min(100, (totalExecutedMinutes / timelineBaseMinutes) * 100)
      : 0;

  const overduePercentage =
    timelineBaseMinutes > 0
      ? Math.min(100, (totalOverdueMinutes / timelineBaseMinutes) * 100)
      : 0;

  const remainingMinutes = Math.max(
    0,
    totalEstimatedMinutes - totalExecutedMinutes,
  );

  const remainingPercentage =
    timelineBaseMinutes > 0
      ? (remainingMinutes / timelineBaseMinutes) * 100
      : 0;

  return {
    totalEstimatedMinutes,
    totalExecutedMinutes,
    totalOverdueMinutes,
    timelineBaseMinutes,
    executedPercentage,
    overduePercentage,
    remainingMinutes,
    remainingPercentage,
  };
}
