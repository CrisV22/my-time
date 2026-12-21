// src/utils/numberUtils.ts

import { TaskEntity } from "@/database/taskRepository";

/**
 * Garante que qualquer valor numérico vindo do banco (SQLite) ou da interface
 * vire um número inteiro maior ou igual a zero.
 *
 * Por que isso existe?
 * Dados externos (como SQLite, JSON ou inputs) podem vir como null, undefined,
 * NaN, números quebrados (ex: 12.7) ou até negativos. Normalizar aqui evita
 * que minutos/segundos negativos ou NaN quebrem cálculos de tempo ou porcentagem.
 */
export function sanitizeNonNegativeInt(value: unknown): number {
  const numeric = Number(value);

  // Se não for um número finito (ex: NaN, Infinity) ou for menor/igual a 0, retorna 0.
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }

  // Corta casas decimais para manter sempre um inteiro limpo.
  return Math.floor(numeric);
}

// Normaliza boolean/number/undefined para inteiro 0 ou 1 exigido pelo SQLite.
export function normalizeAlarmTriggered(
  value: TaskEntity["alarm_triggered"],
): number {
  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }
  if (typeof value === "number") {
    return value === 1 ? 1 : 0;
  }
  return 0;
}
