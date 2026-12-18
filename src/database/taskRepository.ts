// src/database/taskRepository.ts
import * as SQLite from "expo-sqlite";

export interface TaskEntity {
  id: string;
  date: string;
  title: string;
  estimated_minutes: number;
  executed_minutes: number;
  overdue_minutes: number;
  status: "PENDING" | "IN_PROGRESS" | "DONE";
  started_at?: number | null;
  duration_seconds?: number | null;
  remaining_seconds?: number | null;
}

const db = SQLite.openDatabaseSync("tasks.db");

let isInitialized = false;

// Cria as tabelas e migra colunas com segurança
const initDatabase = () => {
  if (isInitialized) return;

  db.execSync(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      estimated_minutes INTEGER DEFAULT 0,
      executed_minutes INTEGER DEFAULT 0,
      overdue_minutes INTEGER DEFAULT 0,
      status TEXT DEFAULT 'PENDING',
      started_at INTEGER,
      duration_seconds INTEGER DEFAULT 0,
      remaining_seconds INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT
    );
  `);

  // Migrações seguras para bancos já existentes
  try {
    db.execSync(`ALTER TABLE tasks ADD COLUMN duration_seconds INTEGER DEFAULT 0;`);
  } catch {}
  try {
    db.execSync(`ALTER TABLE tasks ADD COLUMN remaining_seconds INTEGER DEFAULT 0;`);
  } catch {}

  isInitialized = true;
};

export const taskRepository = {
  // Chame init() manualmente se quiser garantir antes de qualquer coisa
  init: () => {
    initDatabase();
  },

  saveTask: async (task: TaskEntity) => {
    initDatabase(); // Garante que a tabela existe antes de salvar
    db.runSync(
      `INSERT OR REPLACE INTO tasks (
        id, date, title, estimated_minutes, executed_minutes, overdue_minutes,
        status, started_at, duration_seconds, remaining_seconds
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        task.id,
        task.date,
        task.title,
        task.estimated_minutes,
        task.executed_minutes,
        task.overdue_minutes,
        task.status,
        task.started_at ?? null,
        task.duration_seconds ?? 0,
        task.remaining_seconds ?? 0,
      ]
    );
  },

  getTasksByDate: async (date: string): Promise<TaskEntity[]> => {
    initDatabase(); // Garante que a tabela existe antes de consultar
    return db.getAllSync<TaskEntity>(
      `SELECT * FROM tasks WHERE date = ? ORDER BY rowid ASC`,
      [date]
    );
  },

  deleteTask: async (id: string) => {
    initDatabase();
    db.runSync(`DELETE FROM tasks WHERE id = ?`, [id]);
  },

  saveSetting: async (key: string, value: string) => {
    initDatabase();
    db.runSync(
      `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
      [key, value]
    );
  },

  getSetting: async (key: string, defaultValue: string): Promise<string> => {
    initDatabase();
    const row = db.getFirstSync<{ value: string }>(
      `SELECT value FROM settings WHERE key = ?`,
      [key]
    );
    return row?.value ?? defaultValue;
  },
};