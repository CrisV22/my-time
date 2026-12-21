// src/services/alarmService.ts
import { Task } from "@/domain/task";
import { Vibration } from "react-native";

export interface AlarmService {
  triggerTaskAlarm(task: Task): Promise<void> | void;
  stopAlarm(): Promise<void> | void;
}

const ALARM_VIBRATION_PATTERN = [0, 400, 200, 400];

export function createAlarmService(options?: {
  onPlaySound?: (task: Task) => Promise<void> | void;
  onStopSound?: () => Promise<void> | void;
}): AlarmService {
  return {
    async triggerTaskAlarm(task: Task) {
      Vibration.vibrate(ALARM_VIBRATION_PATTERN);
      if (options?.onPlaySound) {
        await options.onPlaySound(task);
      }
    },
    async stopAlarm() {
      Vibration.cancel();
      if (options?.onStopSound) {
        await options.onStopSound();
      }
    },
  };
}
