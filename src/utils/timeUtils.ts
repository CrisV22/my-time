// src/utils/timeUtils.ts

// Converte string "HH:mm" para minutos a partir de 00:00
export const timeToMinutes = (timeStr: string): number => {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
};

// Converte minutos para string "HH:mm"
export const minutesToTime = (totalMinutes: number): string => {
  const normalizedMinutes = (totalMinutes + 24 * 60) % (24 * 60); // Mantém dentro de 24h
  const hours = Math.floor(normalizedMinutes / 60);
  const minutes = normalizedMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

// Calcula o horário final somando os minutos estimados ao horário inicial
export const calculateEndTime = (
  startTime: string,
  totalEstimatedMinutes: number,
): string => {
  const startMinutes = timeToMinutes(startTime);
  return minutesToTime(startMinutes + totalEstimatedMinutes);
};
