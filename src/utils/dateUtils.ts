// src/utils/dateUtils.ts
import { format, isValid, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Retorna a data atual no formato 'YYYY-MM-DD'
 */
export const getTodayString = (): string => {
  return format(new Date(), "yyyy-MM-dd");
};

/**
 * Formata a data atual para exibição amigável (ex: "Qui, 10 de Set")
 */
export const getFormattedTodayText = (): string => {
  const formatted = format(new Date(), "eee, dd 'de' MMM", { locale: ptBR });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

/**
 * Transforma 'YYYY-MM-DD' em 'Sexta-feira, 11 de Setembro'
 */
export const formatDateTitle = (dateString: string): string => {
  if (!dateString) return "";

  // Adiciona o T00:00:00 para evitar desvios de fuso horário local ao converter YYYY-MM-DD
  const parsedDate = parseISO(`${dateString}T00:00:00`);

  if (!isValid(parsedDate)) {
    return dateString;
  }

  const formatted = format(parsedDate, "EEEE, dd 'de' MMMM", { locale: ptBR });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};
