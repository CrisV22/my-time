import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { Task } from "@/domain/task";
import {
  getEstimatedSeconds,
  getTotalElapsedSeconds,
} from "@/domain/taskTimer";

export const TASK_ALARM_CHANNEL_ID = "task-alarms-v3";
// Deve bater com o nome do recurso gerado pelo plugin em `app.json` (sem extensão no Android).
export const TASK_ALARM_SOUND_NAME = "alarm";

const scheduledNotificationsByTaskId = new Map<string, string>();

let isChannelConfigured = false;

export interface AlarmSchedulerService {
  ensurePermissionsAndChannel(): Promise<boolean>;
  syncTaskNotification(task: Task, now?: number): Promise<void>;
  cancelTaskNotification(taskId: string): Promise<void>;
  cancelAllTaskNotifications(): Promise<void>;
}

/**
 * Configura o comportamento de notificação quando o app está em foreground.
 * Na Fase 4 vamos coordenar isso com o modal `activeAlarmTask` para evitar áudio duplicado.
 */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android" || isChannelConfigured) {
    return;
  }

  await Notifications.setNotificationChannelAsync(TASK_ALARM_CHANNEL_ID, {
    name: "Alarmes de tarefas",
    importance: Notifications.AndroidImportance.HIGH,
    sound: TASK_ALARM_SOUND_NAME,
    vibrationPattern: [0, 400, 200, 400],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: false,
  });

  isChannelConfigured = true;
}

export function createAlarmScheduler(): AlarmSchedulerService {
  async function cancelTaskNotification(taskId: string): Promise<void> {
    const existingId = scheduledNotificationsByTaskId.get(taskId);
    scheduledNotificationsByTaskId.delete(taskId);

    if (!existingId) {
      return;
    }

    try {
      await Notifications.cancelScheduledNotificationAsync(existingId);
    } catch (error) {
      if (__DEV__) {
        console.warn("[alarmScheduler] Falha ao cancelar notificação:", error);
      }
    }
  }

  async function ensurePermissionsAndChannel(): Promise<boolean> {
    try {
      await ensureAndroidChannel();

      const current = await Notifications.getPermissionsAsync();
      if (
        current.granted ||
        current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
      ) {
        return true;
      }

      const requested = await Notifications.requestPermissionsAsync();
      return Boolean(
        requested.granted ||
        requested.ios?.status ===
          Notifications.IosAuthorizationStatus.PROVISIONAL,
      );
    } catch (error) {
      if (__DEV__) {
        console.warn("[alarmScheduler] Falha ao verificar permissões:", error);
      }
      return false;
    }
  }

  async function syncTaskNotification(
    task: Task,
    now: number = Date.now(),
  ): Promise<void> {
    const targetSeconds = getEstimatedSeconds(task);
    const elapsedSeconds = getTotalElapsedSeconds(task, now);
    const remainingSeconds = targetSeconds - elapsedSeconds;

    // Só agenda notificação futura quando a tarefa está rodando, tem meta válida,
    // ainda não disparou neste ciclo e ainda falta tempo para estourar.
    const shouldSchedule =
      task.isRunning &&
      targetSeconds > 0 &&
      !task.alarmTriggered &&
      remainingSeconds > 0;

    if (!shouldSchedule) {
      await cancelTaskNotification(task.id);
      return;
    }

    const hasPermission = await ensurePermissionsAndChannel();
    if (!hasPermission) {
      return;
    }

    // Cancela o agendamento anterior antes de criar o novo (ex.: após editar estimativa).
    await cancelTaskNotification(task.id);

    const triggerDate = new Date(now + remainingSeconds * 1000);

    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: "Tempo estimado atingido",
          body: task.title || "Tarefa em andamento",
          sound: TASK_ALARM_SOUND_NAME,
          data: {
            taskId: task.id,
            type: "TASK_ALARM",
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          channelId: TASK_ALARM_CHANNEL_ID,
        },
      });

      scheduledNotificationsByTaskId.set(task.id, notificationId);
    } catch (error) {
      if (__DEV__) {
        console.error("[alarmScheduler] Falha ao agendar notificação:", error);
      }
    }
  }

  async function cancelAllTaskNotifications(): Promise<void> {
    const ids = Array.from(scheduledNotificationsByTaskId.values());
    scheduledNotificationsByTaskId.clear();

    await Promise.allSettled(
      ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
    );
  }

  return {
    ensurePermissionsAndChannel,
    syncTaskNotification,
    cancelTaskNotification,
    cancelAllTaskNotifications,
  };
}

export const alarmSchedulerService: AlarmSchedulerService =
  createAlarmScheduler();
