// src/hooks/useDayTasks.ts
import { Task } from "@/components/TaskCard/TaskCard";
import { TaskEntity, taskRepository } from "@/database/taskRepository";
import {
  cancelTimerEndNotification,
  scheduleTimerEndNotification,
} from "@/utils/timerNotifications";
import { addMinutesToTime } from "@/utils/timeUtils";
import { useEffect, useMemo, useState } from "react";

const mapEntityToTask = (entity: TaskEntity): Task => {
  const durationSeconds = Number(entity.duration_seconds) || 0;
  let isRunning = false;
  let remainingSeconds = durationSeconds;
  let executedSeconds = (Number(entity.executed_minutes) || 0) * 60;

  if (entity.started_at) {
    isRunning = true;
    const elapsed = Math.floor((Date.now() - entity.started_at) / 1000);
    remainingSeconds = Math.max(0, durationSeconds - elapsed);
    executedSeconds = durationSeconds - remainingSeconds;
    if (remainingSeconds <= 0) {
      isRunning = false;
    }
  } else if (entity.remaining_seconds && entity.remaining_seconds > 0) {
    remainingSeconds = entity.remaining_seconds;
    executedSeconds = durationSeconds - remainingSeconds;
  }

  return {
    id: entity.id,
    title: entity.title,
    estimatedMinutes:
      Number(entity.estimated_minutes) || Math.ceil(durationSeconds / 60),
    executedMinutes: Math.floor(executedSeconds / 60),
    executedSeconds,
    durationSeconds,
    remainingSeconds,
    notes: "",
    isRunning,
    startedAt: entity.started_at ?? null,
  };
};

export function useDayTasks(selectedDate: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [manualEndTime, setManualEndTime] = useState("22:00");
  const [isLoading, setIsLoading] = useState(true);

  const [isEndTimePickerModalVisible, setIsEndTimePickerModalVisible] =
    useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isExecutionModalVisible, setIsExecutionModalVisible] = useState(false);
  const [selectedTaskForLog, setSelectedTaskForLog] = useState<Task | null>(
    null
  );

  const [firstTaskTime, setFirstTaskTime] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // 1. CARREGAMENTO (AGORA COM init() ANTES DE TUDO)
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        // 🔥 GARANTE A CRIAÇÃO DA TABELA ANTES DE QUALQUER CONSULTA
        taskRepository.init();

        const loadedEntities = await taskRepository.getTasksByDate(
          selectedDate
        );
        const savedEndTime = await taskRepository.getSetting(
          "manualEndTime",
          "22:00"
        );
        const mappedTasks = loadedEntities.map(mapEntityToTask);

        for (const task of mappedTasks) {
          if (task.isRunning || task.remainingSeconds === 0) {
            await taskRepository.saveTask({
              id: task.id,
              date: selectedDate,
              title: task.title,
              estimated_minutes: task.estimatedMinutes,
              executed_minutes: task.executedMinutes,
              overdue_minutes: Math.max(
                0,
                task.executedMinutes - task.estimatedMinutes
              ),
              status: task.remainingSeconds <= 0 ? "DONE" : "IN_PROGRESS",
              started_at: task.isRunning ? task.startedAt : null,
              duration_seconds: task.durationSeconds,
              remaining_seconds: task.remainingSeconds,
            });
          }
        }

        // Reagenda notificações de tarefas que continuam rodando em background
        for (const task of mappedTasks) {
          if (task.isRunning && task.remainingSeconds > 0) {
            await scheduleTimerEndNotification(
              task.id,
              task.title,
              task.remainingSeconds
            );
          }
        }

        setTasks(mappedTasks);
        setManualEndTime(savedEndTime);

        if (mappedTasks.length > 0) {
          const savedFirstTime = await taskRepository.getSetting(
            `firstTaskTime_${selectedDate}`,
            ""
          );
          setFirstTaskTime(savedFirstTime || "08:00");
        } else {
          setFirstTaskTime(null);
        }
      } catch (error) {
        console.error("Erro ao carregar dados do SQLite:", error);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [selectedDate]);

  // 2. CRONÔMETRO REGRESSIVO
  useEffect(() => {
    const activeTask = tasks.find((t) => t.isRunning);
    if (!activeTask?.startedAt) return;

    const interval = setInterval(() => {
      const now = Date.now();

      setTasks((prevTasks) =>
        prevTasks.map((task) => {
          if (task.isRunning && task.startedAt) {
            const elapsed = Math.floor((now - task.startedAt) / 1000);
            const remaining = Math.max(0, task.durationSeconds - elapsed);
            const executed = task.durationSeconds - remaining;
            const executedMinutes = Math.floor(executed / 60);

            if (remaining === 0 || executedMinutes !== task.executedMinutes) {
              taskRepository.saveTask({
                id: task.id,
                date: selectedDate,
                title: task.title,
                estimated_minutes: task.estimatedMinutes,
                executed_minutes: executedMinutes,
                overdue_minutes: Math.max(
                  0,
                  executedMinutes - task.estimatedMinutes
                ),
                status: remaining === 0 ? "DONE" : "IN_PROGRESS",
                started_at: remaining === 0 ? null : task.startedAt,
                duration_seconds: task.durationSeconds,
                remaining_seconds: remaining,
              });
            }

            // Se o tempo acabou, cancela a notificação agendada (evita duplicidade)
            if (remaining === 0) {
              cancelTimerEndNotification(task.id);
            }

            return {
              ...task,
              executedSeconds: executed,
              executedMinutes,
              remainingSeconds: remaining,
              isRunning: remaining > 0,
              startedAt: remaining > 0 ? task.startedAt : null,
            };
          }
          return task;
        })
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [
    selectedDate,
    tasks.find((t) => t.isRunning)?.id,
    tasks.find((t) => t.isRunning)?.startedAt,
  ]);

  // 3. CÁLCULOS DA LINHA DO TEMPO
  const totalEstimatedMinutes = tasks.reduce(
    (acc, t) => acc + (t.estimatedMinutes || 0),
    0
  );
  const totalExecutedMinutes = tasks.reduce(
    (acc, t) => acc + (t.executedMinutes || 0),
    0
  );
  const totalOverdueMinutes = tasks.reduce((acc, t) => {
    const overdue = (t.executedMinutes || 0) - (t.estimatedMinutes || 0);
    return acc + Math.max(0, overdue);
  }, 0);

  const timelineBaseMinutes = Math.max(
    totalEstimatedMinutes,
    totalExecutedMinutes
  );
  const executedPercentage =
    timelineBaseMinutes > 0
      ? Math.min(100, (totalExecutedMinutes / timelineBaseMinutes) * 100)
      : 0;
  const overduePercentage =
    timelineBaseMinutes > 0
      ? Math.min(100, (totalOverdueMinutes / timelineBaseMinutes) * 100)
      : 0;
  const remainingMinutes = Math.max(
    0,
    totalEstimatedMinutes - totalExecutedMinutes
  );
  const remainingPercentage =
    timelineBaseMinutes > 0
      ? (remainingMinutes / timelineBaseMinutes) * 100
      : 0;

  // 4. AÇÕES E HANDLERS

  const handleSaveEndTime = async (newTime: string) => {
    setManualEndTime(newTime);
    setIsEndTimePickerModalVisible(false);
    await taskRepository.saveSetting("manualEndTime", newTime);
  };

  const handleAddTask = async (
    title: string,
    estimatedMinutes: number,
    notes?: string
  ) => {
    taskRepository.init(); // Garante tabela antes de salvar

    if (tasks.length === 0) {
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;
      setFirstTaskTime(currentHHMM);
      await taskRepository.saveSetting(
        `firstTaskTime_${selectedDate}`,
        currentHHMM
      );
    }

    const taskId = Date.now().toString();
    const durationSeconds = estimatedMinutes * 60;

    const newTask: Task = {
      id: taskId,
      title,
      estimatedMinutes,
      executedMinutes: 0,
      executedSeconds: 0,
      durationSeconds,
      remainingSeconds: durationSeconds,
      notes,
      isRunning: false,
    };

    await taskRepository.saveTask({
      id: taskId,
      date: selectedDate,
      title,
      estimated_minutes: estimatedMinutes,
      executed_minutes: 0,
      overdue_minutes: 0,
      status: "PENDING",
      duration_seconds: durationSeconds,
      remaining_seconds: durationSeconds,
    });

    setTasks((prev) => [...prev, newTask]);
    handleCloseTaskModal();
  };

  const handleUpdateTask = async (
    title: string,
    estimatedMinutes: number,
    notes?: string
  ) => {
    if (!editingTask) return;

    const durationSeconds = estimatedMinutes * 60;
    const newRemainingSeconds = Math.max(
      0,
      durationSeconds - editingTask.executedSeconds
    );

    const updatedTask: Task = {
      ...editingTask,
      title,
      estimatedMinutes,
      durationSeconds,
      remainingSeconds: newRemainingSeconds,
      notes,
    };

    await taskRepository.saveTask({
      id: editingTask.id,
      date: selectedDate,
      title,
      estimated_minutes: estimatedMinutes,
      executed_minutes: editingTask.executedMinutes,
      overdue_minutes: Math.max(
        0,
        editingTask.executedMinutes - estimatedMinutes
      ),
      status: "PENDING",
      started_at: editingTask.startedAt,
      duration_seconds: durationSeconds,
      remaining_seconds: newRemainingSeconds,
    });

    // Se a tarefa editada estiver rodando, reagenda a notificação com o novo restante
    if (editingTask.isRunning && newRemainingSeconds > 0) {
      await scheduleTimerEndNotification(
        editingTask.id,
        title,
        newRemainingSeconds
      );
    } else if (editingTask.isRunning && newRemainingSeconds === 0) {
      await cancelTimerEndNotification(editingTask.id);
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === editingTask.id ? updatedTask : t))
    );
    handleCloseTaskModal();
  };

  const handleDeleteTask = async (id: string) => {
    await cancelTimerEndNotification(id);
    await taskRepository.deleteTask(id);
    const updatedTasks = tasks.filter((task) => task.id !== id);
    setTasks(updatedTasks);
    if (updatedTasks.length === 0) {
      setFirstTaskTime(null);
      await taskRepository.saveSetting(`firstTaskTime_${selectedDate}`, "");
    }
  };

  const handleStartTimer = async (taskId: string, durationSeconds: number) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    if (!targetTask) return;

    const now = Date.now();
    const updatedTask: Task = {
      ...targetTask,
      isRunning: true,
      startedAt: now,
      durationSeconds,
      remainingSeconds: durationSeconds,
      executedSeconds: 0,
      executedMinutes: 0,
      estimatedMinutes: Math.ceil(durationSeconds / 60),
    };

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? updatedTask
          : { ...t, isRunning: false, startedAt: null }
      )
    );

    await taskRepository.saveTask({
      id: updatedTask.id,
      date: selectedDate,
      title: updatedTask.title,
      estimated_minutes: updatedTask.estimatedMinutes,
      executed_minutes: 0,
      overdue_minutes: 0,
      status: "IN_PROGRESS",
      started_at: now,
      duration_seconds: durationSeconds,
      remaining_seconds: durationSeconds,
    });

    // Agenda notificação de término
    await scheduleTimerEndNotification(
      taskId,
      updatedTask.title,
      durationSeconds
    );
  };

  const handleTogglePlay = async (id: string) => {
    const targetTask = tasks.find((t) => t.id === id);
    if (!targetTask) return;

    const now = Date.now();
    const willRun = !targetTask.isRunning;

    if (willRun) {
      const remaining =
        targetTask.remainingSeconds || targetTask.durationSeconds;
      const virtualStartedAt =
        now - (targetTask.durationSeconds - remaining) * 1000;

      const updatedTask: Task = {
        ...targetTask,
        isRunning: true,
        startedAt: virtualStartedAt,
      };

      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? updatedTask
            : { ...t, isRunning: false, startedAt: null }
        )
      );

      await taskRepository.saveTask({
        id: updatedTask.id,
        date: selectedDate,
        title: updatedTask.title,
        estimated_minutes: updatedTask.estimatedMinutes,
        executed_minutes: updatedTask.executedMinutes,
        overdue_minutes: Math.max(
          0,
          updatedTask.executedMinutes - updatedTask.estimatedMinutes
        ),
        status: "IN_PROGRESS",
        started_at: virtualStartedAt,
        duration_seconds: updatedTask.durationSeconds,
        remaining_seconds: remaining,
      });

      // Reagenda notificação com o tempo restante
      await scheduleTimerEndNotification(id, updatedTask.title, remaining);
    } else {
      const elapsed = targetTask.startedAt
        ? Math.floor((now - targetTask.startedAt) / 1000)
        : 0;
      const remaining = Math.max(0, targetTask.durationSeconds - elapsed);
      const executed = targetTask.durationSeconds - remaining;

      const updatedTask: Task = {
        ...targetTask,
        isRunning: false,
        startedAt: null,
        remainingSeconds: remaining,
        executedSeconds: executed,
        executedMinutes: Math.floor(executed / 60),
      };

      setTasks((prev) => prev.map((t) => (t.id === id ? updatedTask : t)));

      await taskRepository.saveTask({
        id: updatedTask.id,
        date: selectedDate,
        title: updatedTask.title,
        estimated_minutes: updatedTask.estimatedMinutes,
        executed_minutes: updatedTask.executedMinutes,
        overdue_minutes: Math.max(
          0,
          updatedTask.executedMinutes - updatedTask.estimatedMinutes
        ),
        status: remaining === 0 ? "DONE" : "IN_PROGRESS",
        started_at: null,
        duration_seconds: updatedTask.durationSeconds,
        remaining_seconds: remaining,
      });

      // Cancela notificação ao pausar
      await cancelTimerEndNotification(id);
    }
  };

  const handleSaveExecutionTime = async (addedMinutes: number) => {
    if (!selectedTaskForLog) return;

    const newExecutedMinutes = Math.max(
      0,
      selectedTaskForLog.executedMinutes + addedMinutes
    );

    const newRemainingSeconds = Math.max(
      0,
      selectedTaskForLog.durationSeconds - newExecutedMinutes * 60
    );

    await taskRepository.saveTask({
      id: selectedTaskForLog.id,
      date: selectedDate,
      title: selectedTaskForLog.title,
      estimated_minutes: selectedTaskForLog.estimatedMinutes,
      executed_minutes: newExecutedMinutes,
      overdue_minutes: Math.max(
        0,
        newExecutedMinutes - selectedTaskForLog.estimatedMinutes
      ),
      status: "IN_PROGRESS",
      duration_seconds: selectedTaskForLog.durationSeconds,
      remaining_seconds: newRemainingSeconds,
    });

    setTasks((prevTasks) =>
      prevTasks.map((t) => {
        if (t.id === selectedTaskForLog.id) {
          return {
            ...t,
            executedMinutes: newExecutedMinutes,
            executedSeconds: newExecutedMinutes * 60,
            remainingSeconds: newRemainingSeconds,
          };
        }
        return t;
      })
    );

    // Se a tarefa ajustada estiver rodando, cancela e reagenda com o novo restante
    if (selectedTaskForLog.isRunning) {
      if (newRemainingSeconds > 0) {
        await scheduleTimerEndNotification(
          selectedTaskForLog.id,
          selectedTaskForLog.title,
          newRemainingSeconds
        );
      } else {
        await cancelTimerEndNotification(selectedTaskForLog.id);
      }
    }

    handleCloseExecutionModal();
  };

  // Controles de Modais
  const handleEditEndTime = () => setIsEndTimePickerModalVisible(true);
  const handleCloseEndTimeModal = () => setIsEndTimePickerModalVisible(false);
  const handleOpenTaskModal = () => {
    setEditingTask(null);
    setIsTaskModalOpen(true);
  };
  const handleOpenEditTaskModal = (id: string) => {
    const taskToEdit = tasks.find((t) => t.id === id);
    if (taskToEdit) {
      setEditingTask(taskToEdit);
      setIsTaskModalOpen(true);
    }
  };
  const handleCloseTaskModal = () => {
    setIsTaskModalOpen(false);
    setEditingTask(null);
  };
  const handleOpenExecutionModal = (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (task) {
      setSelectedTaskForLog(task);
      setIsExecutionModalVisible(true);
    }
  };
  const handleCloseExecutionModal = () => {
    setIsExecutionModalVisible(false);
    setSelectedTaskForLog(null);
  };

  const startTime = tasks.length > 0 ? (firstTaskTime ?? "--:--") : "--:--";
  const calculatedEndTime = useMemo(() => {
    if (startTime === "--:--" || tasks.length === 0) return "--:--";
    return addMinutesToTime(startTime, totalEstimatedMinutes);
  }, [startTime, totalEstimatedMinutes, tasks.length]);

  return {
    tasks,
    startTime,
    manualEndTime,
    calculatedEndTime,
    isEndTimePickerModalVisible,
    isTaskModalOpen,
    editingTask,
    isLoading,
    handleDeleteTask,
    handleEditEndTime,
    handleSaveEndTime,
    handleCloseEndTimeModal,
    handleOpenTaskModal,
    handleOpenEditTaskModal,
    handleCloseTaskModal,
    handleAddTask,
    handleUpdateTask,
    handleTogglePlay,
    handleStartTimer,
    isExecutionModalVisible,
    selectedTaskForLog,
    handleOpenExecutionModal,
    handleCloseExecutionModal,
    handleSaveExecutionTime,
    totalEstimatedMinutes,
    totalExecutedMinutes,
    totalOverdueMinutes,
    timelineBaseMinutes,
    executedPercentage,
    overduePercentage,
    remainingPercentage,
  };
}