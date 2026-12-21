// src/services/taskService.ts

// Repositório responsável pela persistência local no SQLite.
import { taskRepository } from "@/database/taskRepository";

// Tipos e constantes de domínio da tarefa.
import { TASK_STATUS, Task, TaskStatus } from "@/domain/task";

// Mappers entre entidade do SQLite (`TaskEntity`) e modelo de domínio (`Task`).
import { mapEntityToTask, mapTaskToEntity } from "@/domain/taskMapper";

// Regras puras do domínio para cálculo de estimativa e sincronização de cronômetro.
import { getEstimatedSeconds, syncTaskTimer } from "@/domain/taskTimer";

// Serviço responsável por agendar e cancelar notificações locais nativas.
import {
  alarmSchedulerService,
  type AlarmSchedulerService,
} from "@/services/alarmSchedulerService";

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
 * Resultado do registro manual de tempo, sinalizando ao controlador
 * se a soma acabou de ultrapassar a estimativa e deve disparar o alarme.
 */
export interface ManualExecutionResult {
  task: Task;
  shouldTriggerAlarm: boolean;
}

/**
 * Formata um objeto `Date` no padrão "HH:mm" com zero à esquerda.
 */
export function formatTimeHHMM(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

// Converte um modelo de domínio `Task` em entidade, persiste no repositório da data informada
// e sincroniza o agendamento nativo quando a data e o status forem válidos.
export async function persistDayTask(
  date: string,
  task: Task,
  status: TaskStatus,
  repository: TaskPersistencePort = taskRepository,
  scheduler: AlarmSchedulerService = alarmSchedulerService,
  syncNotification: boolean = false,
): Promise<void> {
  if (!date) return;
  const entity = mapTaskToEntity(task, date, status);
  await repository.saveTask(entity);

  // Sincroniza o alarme nativo apenas quando explicitado (ex.: start/pause pelo controller),
  // evitando chamadas redundantes dentro de fluxos que já gerenciam o scheduler.
  if (syncNotification) {
    await scheduler.syncTaskNotification(task);
  }
}

/**
 * Carrega tarefas e configurações do dia no repositório e sincroniza tarefas
 * que já estavam em execução (`isRunning` + `startedAt`) até o instante `nowMs`.
 * Também reconcilia o estado de `alarmTriggered` e o agendamento nativo caso
 * a tarefa tenha excedido a estimativa enquanto o app estava em background.
 */
export async function loadDaySession(
  date: string,
  nowMs: number = Date.now(),
  repository: TaskPersistencePort = taskRepository,
  scheduler: AlarmSchedulerService = alarmSchedulerService,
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
      const targetSeconds = getEstimatedSeconds(syncedTask);

      // Se a tarefa já estourou a meta enquanto estava fora do app e ainda não havia
      // sido marcada como disparada, marca `alarmTriggered: true` e limpa pendência nativa.
      const exceededWhileAway =
        targetSeconds > 0 &&
        syncedTask.executedSeconds >= targetSeconds &&
        !syncedTask.alarmTriggered;

      const reconciledTask: Task = exceededWhileAway
        ? { ...syncedTask, alarmTriggered: true }
        : syncedTask;

      await persistDayTask(
        date,
        reconciledTask,
        TASK_STATUS.IN_PROGRESS,
        repository,
      );

      if (exceededWhileAway) {
        await scheduler.cancelTaskNotification(reconciledTask.id);
      } else {
        await scheduler.syncTaskNotification(reconciledTask, nowMs);
      }

      return reconciledTask;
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

  // Toda tarefa nova inicia sem alarme disparado.
  const newTask: Task = {
    id: now.getTime().toString(),
    title,
    estimatedMinutes,
    executedMinutes: 0,
    executedSeconds: 0,
    notes,
    isRunning: false,
    startedAt: null,
    alarmTriggered: false,
  };

  await persistDayTask(date, newTask, TASK_STATUS.PENDING, repository);

  return {
    task: newTask,
    firstTaskTime,
  };
}

/**
 * Atualiza título, estimativa e notas de uma tarefa existente e persiste
 * preservando o status conforme `isRunning`, rearmando `alarmTriggered` apenas
 * quando a nova estimativa superar o tempo já executado e ressincronizando o agendamento nativo.
 */
export async function updateDayTask(
  date: string,
  currentTask: Task,
  updates: Pick<Task, "title" | "estimatedMinutes" | "notes">,
  repository: TaskPersistencePort = taskRepository,
  scheduler: AlarmSchedulerService = alarmSchedulerService,
): Promise<Task> {
  const candidateTask: Task = {
    ...currentTask,
    title: updates.title,
    estimatedMinutes: updates.estimatedMinutes,
    notes: updates.notes,
  };

  // Rearma o alarme se o usuário estendeu a meta para além do tempo já executado.
  const nextTargetSeconds = getEstimatedSeconds(candidateTask);
  const wasRearmed =
    currentTask.alarmTriggered &&
    nextTargetSeconds > currentTask.executedSeconds;

  const updatedTask: Task = {
    ...candidateTask,
    alarmTriggered: wasRearmed ? false : currentTask.alarmTriggered,
  };

  const status: TaskStatus = updatedTask.isRunning
    ? TASK_STATUS.IN_PROGRESS
    : TASK_STATUS.PENDING;

  await persistDayTask(date, updatedTask, status, repository);

  // Cancela qualquer notificação antiga caso o ciclo tenha sido rearmado
  // e ressincroniza o horário previsto de disparo (se estiver rodando).
  if (wasRearmed) {
    await scheduler.cancelTaskNotification(updatedTask.id);
  }
  await scheduler.syncTaskNotification(updatedTask);

  return updatedTask;
}

/**
 * Remove uma tarefa pelo ID, cancela eventual notificação pendente e,
 * se não restar nenhuma tarefa no dia, limpa a configuração `firstTaskTime_${date}`.
 */
export async function deleteDayTask(
  date: string,
  taskId: string,
  remainingTasksCount: number,
  repository: TaskPersistencePort = taskRepository,
  scheduler: AlarmSchedulerService = alarmSchedulerService,
): Promise<{ shouldClearFirstTaskTime: boolean }> {
  // Cancela o agendamento nativo antes de remover o registro para evitar alarme fantasma.
  await scheduler.cancelTaskNotification(taskId);
  await repository.deleteTask(taskId);

  const shouldClearFirstTaskTime = remainingTasksCount === 0;
  if (shouldClearFirstTaskTime) {
    await repository.saveSetting(`firstTaskTime_${date}`, "");
  }

  return { shouldClearFirstTaskTime };
}

/**
 * Registra minutos manuais adicionais na tarefa, sincroniza `executedSeconds`,
 * detecta se o novo tempo ultrapassou a estimativa neste ciclo (evitando duplicidade),
 * persiste no repositório e atualiza o agendamento nativo.
 */
export async function addManualTaskExecutionTime(
  date: string,
  task: Task,
  addedMinutes: number,
  repository: TaskPersistencePort = taskRepository,
  scheduler: AlarmSchedulerService = alarmSchedulerService,
): Promise<ManualExecutionResult> {
  const newExecutedMinutes = task.executedMinutes + addedMinutes;
  const newExecutedSeconds = newExecutedMinutes * 60;
  const targetSeconds = getEstimatedSeconds(task);

  // Só sinaliza disparo quando há meta válida (> 0), atingiu/excedeu o limite
  // e o alarme ainda não havia disparado neste ciclo.
  const exceededNow =
    targetSeconds > 0 &&
    newExecutedSeconds >= targetSeconds &&
    !task.alarmTriggered;

  const updatedTask: Task = {
    ...task,
    executedMinutes: newExecutedMinutes,
    executedSeconds: newExecutedSeconds,
    alarmTriggered: exceededNow ? true : task.alarmTriggered,
  };

  // Preserva o status real caso a tarefa já estivesse em andamento.
  const status: TaskStatus = updatedTask.isRunning
    ? TASK_STATUS.IN_PROGRESS
    : TASK_STATUS.PENDING;

  await persistDayTask(date, updatedTask, status, repository);

  // Se já estourou agora, cancela qualquer notificação futura; senão, recalcula o restante.
  if (exceededNow) {
    await scheduler.cancelTaskNotification(updatedTask.id);
  } else {
    await scheduler.syncTaskNotification(updatedTask);
  }

  return {
    task: updatedTask,
    shouldTriggerAlarm: exceededNow,
  };
}
