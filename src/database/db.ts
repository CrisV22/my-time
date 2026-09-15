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
      overdue_minutes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'PENDING',
      started_at INTEGER DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  // Adiciona a coluna started_at caso o banco já tenha sido criado em execuções anteriores sem ela
  try {
    await db.execAsync(
      `ALTER TABLE tasks ADD COLUMN started_at INTEGER DEFAULT NULL;`,
    );
  } catch {
    // Se a coluna já existir no banco, o SQLite lança um erro que ignoramos com segurança aqui
  }
}
