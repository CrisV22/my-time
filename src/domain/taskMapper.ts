// src/domain/taskMapper.ts

// Importa o tipo que representa como uma tarefa é armazenada na tabela do SQLite.
import { TaskEntity } from "@/database/taskRepository";

// Importa o tipo `Task` (formato usado pela interface/domínio) e `TaskStatus` (estados possíveis da tarefa).
import { Task, TaskStatus } from "@/domain/task";

// Importa a função utilitária compartilhada que converte valores numéricos/externos
// em inteiros maiores ou iguais a zero (evitando negativos, decimais ou NaN/Infinity).
import { sanitizeNonNegativeInt } from "@/utils/numberUtils";

/**
 * Converte um valor vindo do banco (boolean, 0/1, string ou undefined/null) em boolean estrito.
 */
function parseAlarmTriggered(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return value === 1;
  }
  if (typeof value === "string") {
    return value === "1" || value.toLowerCase() === "true";
  }
  return false;
}

/**
 * Converte um registro vindo do banco de dados (TaskEntity) para o formato de tarefa
 * usado pela aplicação (Task).
 *
 * Responsabilidade desta função: apenas traduzir e normalizar os campos entre os dois
 * formatos. Ela NÃO calcula tempo decorrido de cronômetro — essa responsabilidade fica
 * na camada de domínio do cronômetro (`taskTimer.ts`), evitando duplicar regras de tempo
 * ou perder minutos já acumulados anteriormente.
 *
 * @param entity Registro retornado pelo repositório do banco de dados.
 */
export function mapEntityToTask(entity: TaskEntity): Task {
  // Normaliza os minutos já salvos no banco como inteiro >= 0 (fallback para registros antigos).
  const fallbackMinutes = sanitizeNonNegativeInt(entity.executed_minutes);

  // Prioriza os segundos salvos no banco para não perder frações de minuto (< 60s) ao navegar;
  // se vier nulo/indefinido de um registro legado, converte os minutos consolidados para segundos.
  const executedSeconds =
    entity.executed_seconds !== undefined && entity.executed_seconds !== null
      ? sanitizeNonNegativeInt(entity.executed_seconds)
      : fallbackMinutes * 60;

  // Deriva os minutos inteiros diretamente do total de segundos normalizado.
  const executedMinutes = Math.floor(executedSeconds / 60);

  // No banco, `started_at` preenchido indica que a tarefa estava marcada como em execução.
  // Se vier `undefined`, padronizamos como `null` para deixar o estado explícito.
  const startedAt = entity.started_at ?? null;

  // Hidrata `alarmTriggered` como boolean a partir da coluna binária (0/1) do SQLite.
  const alarmTriggered = parseAlarmTriggered(entity.alarm_triggered);

  return {
    id: entity.id,
    title: entity.title,
    estimatedMinutes: sanitizeNonNegativeInt(entity.estimated_minutes),
    executedMinutes,
    executedSeconds,
    notes: "",
    isRunning: startedAt !== null,
    startedAt,
    alarmTriggered,
  };
}

/**
 * Converte uma tarefa da aplicação (Task) para o formato esperado pelo SQLite
 * (TaskEntity) na hora de salvar ou atualizar um registro.
 *
 * @param task Objeto de tarefa atual da aplicação.
 * @param date Data do dia no formato "YYYY-MM-DD" à qual a tarefa pertence.
 * @param status Estado atual da tarefa no ciclo de vida ("PENDING", "IN_PROGRESS" ou "COMPLETED").
 */
export function mapTaskToEntity(
  task: Task,
  date: string,
  status: TaskStatus,
): TaskEntity {
  // Garante que a estimativa seja um inteiro >= 0 antes de gravar no banco.
  const estimatedMinutes = sanitizeNonNegativeInt(task.estimatedMinutes);

  // Normaliza os segundos executados (ou converte `executedMinutes` caso `executedSeconds` não venha definido)
  // e deriva os minutos inteiros a partir deles para manter os dois campos sempre sincronizados.
  const rawSeconds =
    task.executedSeconds !== undefined && task.executedSeconds !== null
      ? task.executedSeconds
      : task.executedMinutes * 60;
  const executedSeconds = sanitizeNonNegativeInt(rawSeconds);
  const executedMinutes = Math.floor(executedSeconds / 60);

  // Converte o boolean do domínio para 0/1 na fronteira de persistência do SQLite.
  const alarmTriggeredValue: 0 | 1 = task.alarmTriggered ? 1 : 0;

  return {
    id: task.id,
    date,
    title: task.title,
    estimated_minutes: estimatedMinutes,
    executed_minutes: executedMinutes,
    executed_seconds: executedSeconds,
    // Calcula quantos minutos passaram da estimativa (excesso/atraso).
    // O `Math.max(0, ...)` garante que nunca fique negativo quando o executado é menor ou igual ao estimado.
    overdue_minutes: Math.max(0, executedMinutes - estimatedMinutes),
    status,
    // Garante `null` em vez de `undefined` ao enviar para o SQLite.
    started_at: task.startedAt ?? null,
    alarm_triggered: alarmTriggeredValue,
  };
}
