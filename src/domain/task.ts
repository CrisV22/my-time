// src/domain/task.ts
export const TASK_STATUS = {
  PENDING: "PENDING",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
} as const;

export type TaskStatus = (typeof TASK_STATUS)[keyof typeof TASK_STATUS];

export interface Task {
  id: string;
  title: string;
  estimatedMinutes: number;
  executedMinutes: number;
  executedSeconds: number;
  notes?: string;
  isRunning: boolean;
  startedAt: number | null;
  alarmTriggered: boolean;
}
