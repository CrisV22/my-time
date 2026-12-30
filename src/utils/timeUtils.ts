// src/utils/timeUtils.ts

/**
 * Formata um objeto `Date` no padrão "HH:mm" com zero à esquerda.
 */
export function formatDateToHHMM(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Converte string "HH:mm" para minutos a partir de 00:00
 */
export const timeToMinutes = (timeStr: string): number => {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
};

/**
 * Converte minutos para string "HH:mm"
 */
export const minutesToTime = (totalMinutes: number): string => {
  const normalizedMinutes = (totalMinutes + 24 * 60) % (24 * 60); // Mantém dentro de 24h
  const hours = Math.floor(normalizedMinutes / 60);
  const minutes = normalizedMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

/**
 * Calcula o horário final somando os minutos estimados ao horário inicial
 */
export const calculateEndTime = (
  startTime: string,
  totalEstimatedMinutes: number,
): string => {
  const startMinutes = timeToMinutes(startTime);
  return minutesToTime(startMinutes + totalEstimatedMinutes);
};

/**
 * Soma minutos a um horário no formato "HH:MM" e retorna o novo horário "HH:MM".
 * Retorna "--:--" caso os dados de entrada sejam inválidos.
 */
export function addMinutesToTime(
  startTime: string,
  minutesToAdd: number,
): string {
  if (
    !startTime ||
    typeof startTime !== "string" ||
    Number.isNaN(minutesToAdd)
  ) {
    return "--:--";
  }

  const parts = startTime.split(":");
  if (parts.length !== 2) return "--:--";

  const hours = Number.parseInt(parts[0], 10);
  const mins = Number.parseInt(parts[1], 10);

  if (Number.isNaN(hours) || Number.isNaN(mins)) return "--:--";

  // Evita minutos negativos ou NaN
  const safeMinutes = Math.max(0, minutesToAdd || 0);

  const totalMinutes = hours * 60 + mins + safeMinutes;
  const endHours = Math.floor(totalMinutes / 60) % 24;
  const endMins = totalMinutes % 60;

  const formattedHours = String(endHours).padStart(2, "0");
  const formattedMins = String(endMins).padStart(2, "0");

  return `${formattedHours}:${formattedMins}`;
}
