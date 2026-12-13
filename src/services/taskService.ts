// src/services/taskService.ts

// Repositório responsável pela persistência local no SQLite.
import { taskRepository } from "@/database/taskRepository";

// Tipos e constantes de domínio da tarefa.
import { TASK_STATUS, Task, TaskStatus } from "@/domain/task";

// Mappers entre entidade do SQLite (`TaskEntity`) e modelo de domínio (`Task`).
import { mapEntityToTask, mapTaskToEntity } from "@/domain/taskMapper";

// Regra pura do domínio para sincronizar o tempo decorrido de uma tarefa ao carregar.
import { syncTaskTimer } from "@/domain/taskTimer";

/**
 * Contrato de persistência utilizado pelo serviço de tarefas.
 * Permite injetar um repositório falso/mockado nos testes unitários.
 */
export interface TaskPersistencePort {
  getTasksByDate: typeof taskRepository.getTasksByDate;
  saveTask: typeof taskRepository.saveTask;
  deleteTask: typeof taskRepository.deleteTask;
  getSetting: typeof taskRepository.getSetting;
  saveSetting: typeof taskRepository.saveSetting;
}

/**
 * Dados iniciais carregados para compor a sessão de um dia.
 */
export interface DaySessionData {
  tasks: Task[];
  manualEndTime: string;
  firstTaskTime: string | null;
}

/**
 * Entrada para criação de uma nova tarefa no dia.
 */
export interface CreateDayTaskInput {
  date: string;
  existingTasksCount: number;
  title: string;
  estimatedMinutes: number;
  notes?: string;
  now?: Date;
}

/**
 * Resultado da criação de tarefa, incluindo o horário inicial caso seja a primeira do dia.
 */
export interface CreateDayTaskResult {
  task: Task;
  firstTaskTime?: string;
}

/**
 * Formata um objeto `Date` no padrão "HH:mm" com zero à esquerda.
 */
export function formatTimeHHMM(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Converte um modelo de domínio `Task` em entidade e persiste no repositório da data informada.
 */
export async function persistDayTask(
  date: string,
  task: Task,
  status: TaskStatus,
  repository: TaskPersistencePort = taskRepository,
): Promise<void> {
  if (!date) return;
  const entity = mapTaskToEntity(task, date, status);
  await repository.saveTask(entity);
}

/**
 * Carrega tarefas e configurações do dia no repositório e sincroniza tarefas
 * que já estavam em execução (`isRunning` + `startedAt`) até o instante `nowMs`.
 */
export async function loadDaySession(
  date: string,
  nowMs: number = Date.now(),
  repository: TaskPersistencePort = taskRepository,
): Promise<DaySessionData> {
  const loadedEntities = await repository.getTasksByDate(date);
  const savedEndTime = await repository.getSetting("manualEndTime", "22:00");

  // Hidrata cada registro do banco e, se estiver em execução, calcula o tempo decorrido
  // até `nowMs` e persiste o estado sincronizado antes de devolver para a tela.
  const hydratedTasks = await Promise.all(
    loadedEntities.map(async (entity) => {
      const mappedTask = mapEntityToTask(entity);
      if (!mappedTask.isRunning || mappedTask.startedAt == null) {
        return mappedTask;
      }

      const syncedTask = syncTaskTimer(mappedTask, nowMs);
      await persistDayTask(
        date,
        syncedTask,
        TASK_STATUS.IN_PROGRESS,
        repository,
      );
      return syncedTask;
    }),
  );

  let firstTaskTime: string | null = null;
  if (hydratedTasks.length > 0) {
    const savedFirstTime = await repository.getSetting(
      `firstTaskTime_${date}`,
      "",
    );
    firstTaskTime = savedFirstTime || "08:00";
  }

  return {
    tasks: hydratedTasks,
    manualEndTime: savedEndTime,
    firstTaskTime,
  };
}

/**
 * Persiste o novo horário limite manual (`manualEndTime`) nas configurações.
 */
export async function saveDayManualEndTime(
  newTime: string,
  repository: TaskPersistencePort = taskRepository,
): Promise<void> {
  await repository.saveSetting("manualEndTime", newTime);
}

/**
 * Cria uma nova tarefa para o dia, define e persiste o horário da primeira tarefa
 * quando a lista do dia está vazia e salva a tarefa como `PENDING`.
 */
export async function createDayTask(
  input: CreateDayTaskInput,
  repository: TaskPersistencePort = taskRepository,
): Promise<CreateDayTaskResult> {
  const {
    date,
    existingTasksCount,
    title,
    estimatedMinutes,
    notes,
    now = new Date(),
  } = input;

  let firstTaskTime: string | undefined;

  if (existingTasksCount === 0) {
    firstTaskTime = formatTimeHHMM(now);
    await repository.saveSetting(`firstTaskTime_${date}`, firstTaskTime);
  }

  const newTask: Task = {
    id: now.getTime().toString(),
    title,
    estimatedMinutes,
    executedMinutes: 0,
    executedSeconds: 0,
    notes,
    isRunning: false,
    startedAt: null,
  };

  await persistDayTask(date, newTask, TASK_STATUS.PENDING, repository);

  return {
    task: newTask,
    firstTaskTime,
  };
}

/**
 * Atualiza título, estimativa e notas de uma tarefa existente e persiste
 * preservando o status conforme `isRunning`.
 */
export async function updateDayTask(
  date: string,
  currentTask: Task,
  updates: Pick<Task, "title" | "estimatedMinutes" | "notes">,
  repository: TaskPersistencePort = taskRepository,
): Promise<Task> {
  const updatedTask: Task = {
    ...currentTask,
    title: updates.title,
    estimatedMinutes: updates.estimatedMinutes,
    notes: updates.notes,
  };

  const status: TaskStatus = updatedTask.isRunning
    ? TASK_STATUS.IN_PROGRESS
    : TASK_STATUS.PENDING;

  await persistDayTask(date, updatedTask, status, repository);
  return updatedTask;
}

/**
 * Remove uma tarefa pelo ID e, se não restar nenhuma tarefa no dia,
 * limpa a configuração `firstTaskTime_${date}`.
 */
export async function deleteDayTask(
  date: string,
  taskId: string,
  remainingTasksCount: number,
  repository: TaskPersistencePort = taskRepository,
): Promise<{ shouldClearFirstTaskTime: boolean }> {
  await repository.deleteTask(taskId);

  const shouldClearFirstTaskTime = remainingTasksCount === 0;
  if (shouldClearFirstTaskTime) {
    await repository.saveSetting(`firstTaskTime_${date}`, "");
  }

  return { shouldClearFirstTaskTime };
}

/**
 * Registra minutos manuais adicionais na tarefa, sincroniza `executedSeconds`
 * e persiste o novo estado no repositório.
 */
export async function addManualTaskExecutionTime(
  date: string,
  task: Task,
  addedMinutes: number,
  repository: TaskPersistencePort = taskRepository,
): Promise<Task> {
  const newExecutedMinutes = task.executedMinutes + addedMinutes;

  const updatedTask: Task = {
    ...task,
    executedMinutes: newExecutedMinutes,
    executedSeconds: newExecutedMinutes * 60,
  };

  await persistDayTask(date, updatedTask, TASK_STATUS.IN_PROGRESS, repository);
  return updatedTask;
}
