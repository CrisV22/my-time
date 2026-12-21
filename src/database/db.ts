// src/database/db.ts
import * as SQLite from "expo-sqlite";

let dbInstance: SQLite.SQLiteDatabase | null = null;

// Abre ou recupera a conexão singleton com o banco
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync("day_app.db");
    await initDatabase(dbInstance);
  }
  return dbInstance;
}

// Cria as tabelas necessárias na primeira inicialização
async function initDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,               -- Formato YYYY-MM-DD
      title TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL,
      executed_minutes INTEGER NOT NULL DEFAULT 0,
      executed_seconds INTEGER NOT NULL DEFAULT 0,
      overdue_minutes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'PENDING',
      started_at INTEGER DEFAULT NULL,
      alarm_triggered INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  // Garante compatibilidade com bancos já existentes antes da coluna `started_at`
  try {
    await db.execAsync(
      `ALTER TABLE tasks ADD COLUMN started_at INTEGER DEFAULT NULL;`,
    );
  } catch {
    // Coluna já existe; ignora com segurança
  }

  // Garante compatibilidade com bancos já existentes para não perder frações de minuto (< 60s)
  try {
    await db.execAsync(
      `ALTER TABLE tasks ADD COLUMN executed_seconds INTEGER NOT NULL DEFAULT 0;`,
    );
  } catch {
    // Coluna já existe; ignora com segurança
  }

  // Garante compatibilidade com bancos já existentes para persistir se o alarme já disparou (0/1)
  try {
    await db.execAsync(
      `ALTER TABLE tasks ADD COLUMN alarm_triggered INTEGER NOT NULL DEFAULT 0;`,
    );
  } catch {
    // Coluna já existe; ignora com segurança
  }
}
