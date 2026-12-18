// src/utils/timerNotifications.ts
import * as Notifications from "expo-notifications";

// Mapeia taskId -> notificationId agendado
const scheduledIds: Record<string, string> = {};

/**
 * Agenda uma notificação para disparar quando o tempo da tarefa terminar.
 * Cancela qualquer agendamento anterior da mesma tarefa antes de agendar.
 */
export async function scheduleTimerEndNotification(
  taskId: string,
  taskTitle: string,
  durationSeconds: number
) {
  // Cancela agendamento anterior da mesma tarefa, se existir
  await cancelTimerEndNotification(taskId);

  if (durationSeconds <= 0) return;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "Tempo esgotado!",
      body: `A tarefa "${taskTitle}" foi concluída.`,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: durationSeconds,
      repeats: false,
    },
  });

  scheduledIds[taskId] = id;
}

/**
 * Cancela a notificação agendada de uma tarefa específica.
 */
export async function cancelTimerEndNotification(taskId: string) {
  const id = scheduledIds[taskId];
  if (id) {
    await Notifications.cancelScheduledNotificationAsync(id);
    delete scheduledIds[taskId];
  }
}

/**
 * Cancela todas as notificações agendadas por este utilitário.
 * Útil ao trocar de dia ou limpar estado.
 */
export async function cancelAllTimerNotifications() {
  const ids = Object.values(scheduledIds);
  await Promise.all(
    ids.map((id) => Notifications.cancelScheduledNotificationAsync(id))
  );
  Object.keys(scheduledIds).forEach((key) => delete scheduledIds[key]);
}

/**
 * Reagenda a notificação caso a tarefa já esteja rodando em background.
 */
export async function rescheduleIfRunning(
  taskId: string,
  taskTitle: string,
  remainingSeconds: number
) {
  if (remainingSeconds > 0) {
    await scheduleTimerEndNotification(taskId, taskTitle, remainingSeconds);
  }
}