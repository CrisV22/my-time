// src/database/taskRepository.ts
import { getDatabase } from "./db";

export interface TaskEntity {
  id: string;
  date: string;
  title: string;
  estimated_minutes: number;
  executed_minutes: number;
  executed_seconds?: number | null;
  overdue_minutes: number;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  started_at?: number | null;
}

export const taskRepository = {
  // Buscar todas as tarefas de uma data específica
  async getTasksByDate(date: string): Promise<TaskEntity[]> {
    const db = await getDatabase();
    return await db.getAllAsync<TaskEntity>(
      "SELECT * FROM tasks WHERE date = ? ORDER BY rowid ASC;",
      [date],
    );
  },

  // Inserir ou atualizar uma tarefa preservando segundos acumulados e instante de início
  async saveTask(task: TaskEntity): Promise<void> {
    const db = await getDatabase();
    // Garante consistência caso algum chamador passe apenas `executed_minutes`
    const resolvedSeconds =
      task.executed_seconds !== undefined && task.executed_seconds !== null
        ? task.executed_seconds
        : task.executed_minutes * 60;

    await db.runAsync(
      `INSERT INTO tasks (id, date, title, estimated_minutes, executed_minutes, executed_seconds, overdue_minutes, status, started_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         estimated_minutes = excluded.estimated_minutes,
         executed_minutes = excluded.executed_minutes,
         executed_seconds = excluded.executed_seconds,
         overdue_minutes = excluded.overdue_minutes,
         status = excluded.status,
         started_at = excluded.started_at;`,
      [
        task.id,
        task.date,
        task.title,
        task.estimated_minutes,
        task.executed_minutes,
        resolvedSeconds,
        task.overdue_minutes,
        task.status,
        task.started_at ?? null,
      ],
    );
  },

  // Deletar uma tarefa por ID
  async deleteTask(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM tasks WHERE id = ?;", [id]);
  },

  // Salvar uma configuração em chave/valor (ex: manualEndTime)
  async saveSetting(key: string, value: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
      [key, value],
    );
  },

  // Buscar uma configuração
  async getSetting(key: string, defaultValue: string): Promise<string> {
    const db = await getDatabase();
    const result = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM settings WHERE key = ?;",
      [key],
    );
    return result?.value ?? defaultValue;
  },
};
