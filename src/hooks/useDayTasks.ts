// src/hooks/useDayTasks.ts
import { Task } from "@/components/TaskCard/TaskCard";
import { TaskEntity, taskRepository } from "@/database/taskRepository";
import { addMinutesToTime } from "@/utils/timeUtils";
import { useEffect, useMemo, useState } from "react";

// Converte do formato do SQLite (TaskEntity) para o formato da Interface (Task)
const mapEntityToTask = (entity: TaskEntity): Task => {
  const baseExecutedSeconds = (Number(entity.executed_minutes) || 0) * 60;
  let isRunning = false;
  let currentSeconds = baseExecutedSeconds;

  // Se tem started_at, a tarefa está rodando em background!
  if (entity.started_at) {
    isRunning = true;
    // O started_at virtual já contém todo o histórico acumulado + tempo de background
    currentSeconds = Math.max(
      0,
      Math.floor((Date.now() - entity.started_at) / 1000),
    );
  }

  return {
    id: entity.id,
    title: entity.title,
    estimatedMinutes: Number(entity.estimated_minutes) || 0,
    executedMinutes: Math.floor(currentSeconds / 60),
    executedSeconds: currentSeconds,
    notes: "",
    isRunning,
    startedAt: entity.started_at ?? null,
  };
};

export function useDayTasks(selectedDate: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [manualEndTime, setManualEndTime] = useState("22:00");
  // const [endTime, setEndTime] = useState("--:--");
  const [isLoading, setIsLoading] = useState(true);

  const [isEndTimePickerModalVisible, setIsEndTimePickerModalVisible] =
    useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

  const [firstTaskTime, setFirstTaskTime] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Modal de Registro de Execução
  const [isExecutionModalVisible, setIsExecutionModalVisible] = useState(false);
  const [selectedTaskForLog, setSelectedTaskForLog] = useState<Task | null>(
    null,
  );

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const loadedEntities =
          await taskRepository.getTasksByDate(selectedDate);
        const savedEndTime = await taskRepository.getSetting(
          "manualEndTime",
          "22:00",
        );

        const mappedTasks = loadedEntities.map(mapEntityToTask);

        // Persiste no SQLite tarefas que continuavam rodando enquanto o app estava fechado
        for (const task of mappedTasks) {
          if (task.isRunning) {
            await taskRepository.saveTask({
              id: task.id,
              date: selectedDate,
              title: task.title,
              estimated_minutes: task.estimatedMinutes,
              executed_minutes: task.executedMinutes,
              overdue_minutes: Math.max(
                0,
                task.executedMinutes - task.estimatedMinutes,
              ),
              status: "IN_PROGRESS",
              started_at: task.startedAt,
            });
          }
        }

        setTasks(mappedTasks);
        setManualEndTime(savedEndTime);

        if (mappedTasks.length > 0) {
          const savedFirstTime = await taskRepository.getSetting(
            `firstTaskTime_${selectedDate}`,
            "",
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

  // 2. CRONÔMETRO (PLAY / PAUSE)
  useEffect(() => {
    const activeTask = tasks.find((t) => t.isRunning);
    if (!activeTask?.startedAt) return;

    const interval = setInterval(() => {
      const now = Date.now();

      setTasks((prevTasks) =>
        prevTasks.map((task) => {
          if (task.isRunning && task.startedAt) {
            const totalSeconds = Math.max(
              0,
              Math.floor((now - task.startedAt) / 1000),
            );
            const totalMinutes = Math.floor(totalSeconds / 60);

            // Se mudou de minuto, persiste em background no SQLite para não perder caso o app feche
            if (totalMinutes !== task.executedMinutes) {
              taskRepository.saveTask({
                id: task.id,
                date: selectedDate,
                title: task.title,
                estimated_minutes: task.estimatedMinutes,
                executed_minutes: totalMinutes,
                overdue_minutes: Math.max(
                  0,
                  totalMinutes - task.estimatedMinutes,
                ),
                status: "IN_PROGRESS",
                started_at: task.startedAt,
              });
            }

            return {
              ...task,
              executedSeconds: totalSeconds,
              executedMinutes: totalMinutes,
            };
          }
          return task;
        }),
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
    0,
  );
  const totalExecutedMinutes = tasks.reduce(
    (acc, t) => acc + (t.executedMinutes || 0),
    0,
  );

  const totalOverdueMinutes = tasks.reduce((acc, t) => {
    const overdue = (t.executedMinutes || 0) - (t.estimatedMinutes || 0);
    return acc + Math.max(0, overdue);
  }, 0);

  const timelineBaseMinutes = Math.max(
    totalEstimatedMinutes,
    totalExecutedMinutes,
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
    totalEstimatedMinutes - totalExecutedMinutes,
  );
  const remainingPercentage =
    timelineBaseMinutes > 0
      ? (remainingMinutes / timelineBaseMinutes) * 100
      : 0;

  // 4. AÇÕES E HANDLERS PERSISTIDOS

  const handleSaveEndTime = async (newTime: string) => {
    setManualEndTime(newTime);
    setIsEndTimePickerModalVisible(false);
    await taskRepository.saveSetting("manualEndTime", newTime);
  };

  const handleAddTask = async (
    title: string,
    estimatedMinutes: number,
    notes?: string,
  ) => {
    // Se for a primeira tarefa criada no dia, define o horário inicial do dia
    if (tasks.length === 0) {
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      setFirstTaskTime(currentHHMM);

      // Persiste a hora exata da 1ª tarefa vinculada a essa data
      await taskRepository.saveSetting(
        `firstTaskTime_${selectedDate}`,
        currentHHMM,
      );
    }

    const taskId = Date.now().toString();
    const newTask: Task = {
      id: taskId,
      title,
      estimatedMinutes,
      executedMinutes: 0,
      executedSeconds: 0,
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
    });

    setTasks((prev) => [...prev, newTask]);
    handleCloseTaskModal();
  };

  const handleUpdateTask = async (
    title: string,
    estimatedMinutes: number,
    notes?: string,
  ) => {
    if (!editingTask) return;

    const updatedTask = { ...editingTask, title, estimatedMinutes, notes };

    // Atualiza no SQLite
    await taskRepository.saveTask({
      id: editingTask.id,
      date: selectedDate,
      title,
      estimated_minutes: estimatedMinutes,
      executed_minutes: editingTask.executedMinutes,
      overdue_minutes: Math.max(
        0,
        editingTask.executedMinutes - estimatedMinutes,
      ),
      status: "PENDING",
    });

    setTasks((prev) =>
      prev.map((t) => (t.id === editingTask.id ? updatedTask : t)),
    );
    handleCloseTaskModal();
  };

  const handleDeleteTask = async (id: string) => {
    // 1. Remove a tarefa do SQLite
    await taskRepository.deleteTask(id);

    // 2. Calcula a nova lista a partir do estado atual
    const updatedTasks = tasks.filter((task) => task.id !== id);

    // 3. Atualiza o estado da lista
    setTasks(updatedTasks);

    // 4. Se apagou todas, limpa o horário inicial na memória e no banco
    if (updatedTasks.length === 0) {
      setFirstTaskTime(null);
      await taskRepository.saveSetting(`firstTaskTime_${selectedDate}`, "");
    }
  };

  const handleSaveExecutionTime = async (addedMinutes: number) => {
    if (!selectedTaskForLog) return;

    const newExecutedMinutes =
      selectedTaskForLog.executedMinutes + addedMinutes;

    await taskRepository.saveTask({
      id: selectedTaskForLog.id,
      date: selectedDate,
      title: selectedTaskForLog.title,
      estimated_minutes: selectedTaskForLog.estimatedMinutes,
      executed_minutes: newExecutedMinutes,
      overdue_minutes: Math.max(
        0,
        newExecutedMinutes - selectedTaskForLog.estimatedMinutes,
      ),
      status: "IN_PROGRESS",
    });

    setTasks((prevTasks) =>
      prevTasks.map((t) => {
        if (t.id === selectedTaskForLog.id) {
          return {
            ...t,
            executedMinutes: newExecutedMinutes,
            executedSeconds: newExecutedMinutes * 60,
          };
        }
        return t;
      }),
    );

    handleCloseExecutionModal();
  };

  const calculateElapsedFromStart = (
    startedAt: number | null | undefined,
    now: number,
  ) => {
    const totalSeconds = startedAt
      ? Math.max(0, Math.floor((now - startedAt) / 1000))
      : 0;
    const totalMinutes = Math.floor(totalSeconds / 60);

    return { totalSeconds, totalMinutes };
  };

  const persistTaskState = async (
    task: Task,
    date: string,
    status: "PENDING" | "IN_PROGRESS",
  ) => {
    await taskRepository.saveTask({
      id: task.id,
      date,
      title: task.title,
      estimated_minutes: task.estimatedMinutes,
      executed_minutes: task.executedMinutes,
      overdue_minutes: Math.max(
        0,
        task.executedMinutes - task.estimatedMinutes,
      ),
      status,
      started_at: task.startedAt,
    });
  };

  const handleTogglePlay = async (id: string) => {
    const targetTask = tasks.find((t) => t.id === id);
    if (!targetTask) return;

    const now = Date.now();
    const willRun = !targetTask.isRunning;

    if (willRun) {
      // 1. [ALTERADO] Identifica e pausa no estado e no SQLite qualquer tarefa que já estava rodando
      const previousRunningTask = tasks.find((t) => t.id !== id && t.isRunning);
      let pausedPreviousTask: Task | null = null;

      if (previousRunningTask) {
        const { totalSeconds, totalMinutes } = calculateElapsedFromStart(
          previousRunningTask.startedAt,
          now,
        );

        pausedPreviousTask = {
          ...previousRunningTask,
          isRunning: false,
          startedAt: null,
          executedMinutes: totalMinutes,
          executedSeconds: totalSeconds,
        };
      }

      // 2. DANDO PLAY na tarefa selecionada:
      const alreadyExecutedMs = targetTask.executedMinutes * 60 * 1000;
      const virtualStartedAt = now - alreadyExecutedMs;

      const updatedTask: Task = {
        ...targetTask,
        isRunning: true,
        startedAt: virtualStartedAt,
      };

      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === id) return updatedTask;
          if (pausedPreviousTask && t.id === pausedPreviousTask.id) {
            return pausedPreviousTask;
          }
          return { ...t, isRunning: false, startedAt: null };
        }),
      );

      // 3. [ALTERADO] Persiste tanto a pausa da tarefa anterior quanto o play da nova
      await Promise.all([
        pausedPreviousTask
          ? persistTaskState(pausedPreviousTask, selectedDate, "IN_PROGRESS")
          : Promise.resolve(),
        persistTaskState(updatedTask, selectedDate, "IN_PROGRESS"),
      ]);
    } else {
      // 4. [ALTERADO] DANDO PAUSE: reutiliza o cálculo de tempo e a persistência padronizada
      const { totalSeconds, totalMinutes } = calculateElapsedFromStart(
        targetTask.startedAt,
        now,
      );

      const updatedTask: Task = {
        ...targetTask,
        isRunning: false,
        startedAt: null,
        executedMinutes: totalMinutes,
        executedSeconds: totalSeconds,
      };

      setTasks((prev) => prev.map((t) => (t.id === id ? updatedTask : t)));
      await persistTaskState(updatedTask, selectedDate, "IN_PROGRESS");
    }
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

  // Cálculos de Tempo
  // Se não houver tarefas ou se firstTaskTime for null, o startTime será "--:--"
  const startTime = tasks.length > 0 ? (firstTaskTime ?? "--:--") : "--:--";

  const calculatedEndTime = useMemo(() => {
    // Se não houver startTime válido ou não houver tarefas, retorna "--:--"
    if (startTime === "--:--" || tasks.length === 0) {
      return "--:--";
    }
    return addMinutesToTime(startTime, totalEstimatedMinutes);
  }, [startTime, totalEstimatedMinutes, tasks.length]);

  return {
    tasks,
    startTime,
    manualEndTime,
    // endTime,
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
