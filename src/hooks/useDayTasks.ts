// src/hooks/useDayTasks.ts

// Hooks do React para memorização de callbacks, ciclo de vida, estado e ref.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// Repositório responsável pela persistência local no SQLite.
import { taskRepository } from "@/database/taskRepository";

// Tipos e constantes de domínio da tarefa.
import { TASK_STATUS, Task, TaskStatus } from "@/domain/task";

// Mappers entre entidade do SQLite (`TaskEntity`) e modelo de domínio (`Task`).
import { mapEntityToTask, mapTaskToEntity } from "@/domain/taskMapper";

// Regra pura do domínio para sincronizar o tempo decorrido de uma tarefa ao carregar.
import { syncTaskTimer } from "@/domain/taskTimer";

// Funções puras para cálculos da linha do tempo, horário inicial e previsão de término.
import {
  calculateDayEndTime,
  calculateDayTimelineMetrics,
  resolveDayStartTime,
} from "@/domain/timelineCalculator";

// Hook especializado na orquestração do cronômetro (intervalo de 1s, exclusividade e callbacks).
import { useTaskTimer } from "@/hooks/useTaskTimer";

/**
 * Hook responsável por carregar e gerenciar as tarefas de um dia,
 * delegando a orquestração do cronômetro ao `useTaskTimer`, os cálculos da linha do tempo
 * ao `timelineCalculator` e a persistência ao `taskRepository`.
 */
export function useDayTasks(selectedDate: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [manualEndTime, setManualEndTime] = useState("22:00");
  const [isLoading, setIsLoading] = useState(true);

  const [isEndTimePickerModalVisible, setIsEndTimePickerModalVisible] =
    useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

  const [firstTaskTime, setFirstTaskTime] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Estado do modal de registro manual de tempo de execução.
  const [isExecutionModalVisible, setIsExecutionModalVisible] = useState(false);
  const [selectedTaskForLog, setSelectedTaskForLog] = useState<Task | null>(
    null,
  );

  // Ref para evitar que `loadData` dispare persistência se a tela desmontar durante a leitura.
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Helper centralizado para converter `Task` -> `TaskEntity` e salvar no SQLite.
  const persistTask = useCallback(
    async (task: Task, status: TaskStatus) => {
      if (!selectedDate) return;
      const entity = mapTaskToEntity(task, selectedDate, status);
      await taskRepository.saveTask(entity);
    },
    [selectedDate],
  );

  // 1. CARREGAMENTO INICIAL DO DIA NO SQLITE
  useEffect(() => {
    if (!selectedDate) return;

    let isCancelled = false;

    async function loadData() {
      setIsLoading(true);
      try {
        const loadedEntities =
          await taskRepository.getTasksByDate(selectedDate);
        const savedEndTime = await taskRepository.getSetting(
          "manualEndTime",
          "22:00",
        );

        const now = Date.now();

        // Converte cada entidade para `Task` e, se estava rodando (`isRunning` + `startedAt`),
        // sincroniza o tempo decorrido até `now` e persiste o estado atualizado.
        const hydratedTasks = await Promise.all(
          loadedEntities.map(async (entity) => {
            const mappedTask = mapEntityToTask(entity);
            if (!mappedTask.isRunning || mappedTask.startedAt == null) {
              return mappedTask;
            }

            const syncedTask = syncTaskTimer(mappedTask, now);
            await persistTask(syncedTask, TASK_STATUS.IN_PROGRESS);
            return syncedTask;
          }),
        );

        if (isCancelled || !isMountedRef.current) return;

        setTasks(hydratedTasks);
        setManualEndTime(savedEndTime);

        if (hydratedTasks.length > 0) {
          const savedFirstTime = await taskRepository.getSetting(
            `firstTaskTime_${selectedDate}`,
            "",
          );
          if (!isCancelled && isMountedRef.current) {
            setFirstTaskTime(savedFirstTime || "08:00");
          }
        } else {
          setFirstTaskTime(null);
        }
      } catch (error) {
        console.error("Erro ao carregar dados do SQLite:", error);
      } finally {
        if (!isCancelled && isMountedRef.current) {
          setIsLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      isCancelled = true;
    };
  }, [selectedDate, persistTask]);

  // Callbacks de persistência disparados pelo `useTaskTimer` apenas em início e pausa.
  const handleTaskStart = useCallback(
    async (startedTask: Task) => {
      await persistTask(startedTask, TASK_STATUS.IN_PROGRESS);
    },
    [persistTask],
  );

  const handleTaskPause = useCallback(
    async (pausedTask: Task) => {
      await persistTask(pausedTask, TASK_STATUS.IN_PROGRESS);
    },
    [persistTask],
  );

  // 2. ORQUESTRAÇÃO DO CRONÔMETRO DELEGADA AO `useTaskTimer`
  const { toggleTimer } = useTaskTimer({
    tasks,
    onUpdateTasks: setTasks,
    onTaskStart: handleTaskStart,
    onTaskPause: handleTaskPause,
  });

  // 3. CÁLCULOS DA LINHA DO TEMPO DELEGADOS AO `timelineCalculator`
  const {
    totalEstimatedMinutes,
    totalExecutedMinutes,
    totalOverdueMinutes,
    timelineBaseMinutes,
    executedPercentage,
    overduePercentage,
    remainingPercentage,
  } = useMemo(() => calculateDayTimelineMetrics(tasks), [tasks]);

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
    // Se for a primeira tarefa criada no dia, define o horário inicial do dia.
    if (tasks.length === 0) {
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      setFirstTaskTime(currentHHMM);

      await taskRepository.saveSetting(
        `firstTaskTime_${selectedDate}`,
        currentHHMM,
      );
    }

    const newTask: Task = {
      id: Date.now().toString(),
      title,
      estimatedMinutes,
      executedMinutes: 0,
      executedSeconds: 0,
      notes,
      isRunning: false,
      startedAt: null,
    };

    await persistTask(newTask, TASK_STATUS.PENDING);
    setTasks((prev) => [...prev, newTask]);
    handleCloseTaskModal();
  };

  const handleUpdateTask = async (
    title: string,
    estimatedMinutes: number,
    notes?: string,
  ) => {
    if (!editingTask) return;

    const updatedTask: Task = {
      ...editingTask,
      title,
      estimatedMinutes,
      notes,
    };

    await persistTask(
      updatedTask,
      updatedTask.isRunning ? TASK_STATUS.IN_PROGRESS : TASK_STATUS.PENDING,
    );

    setTasks((prev) =>
      prev.map((t) => (t.id === editingTask.id ? updatedTask : t)),
    );
    handleCloseTaskModal();
  };

  const handleDeleteTask = async (id: string) => {
    await taskRepository.deleteTask(id);

    const updatedTasks = tasks.filter((task) => task.id !== id);
    setTasks(updatedTasks);

    if (updatedTasks.length === 0) {
      setFirstTaskTime(null);
      await taskRepository.saveSetting(`firstTaskTime_${selectedDate}`, "");
    }
  };

  const handleSaveExecutionTime = async (addedMinutes: number) => {
    if (!selectedTaskForLog) return;

    const newExecutedMinutes =
      selectedTaskForLog.executedMinutes + addedMinutes;

    const updatedTask: Task = {
      ...selectedTaskForLog,
      executedMinutes: newExecutedMinutes,
      executedSeconds: newExecutedMinutes * 60,
    };

    await persistTask(updatedTask, TASK_STATUS.IN_PROGRESS);

    setTasks((prevTasks) =>
      prevTasks.map((t) => (t.id === selectedTaskForLog.id ? updatedTask : t)),
    );

    handleCloseExecutionModal();
  };

  // Delega play/pause diretamente ao `toggleTimer` do `useTaskTimer`.
  const handleTogglePlay = useCallback(
    (id: string) => {
      toggleTimer(id);
    },
    [toggleTimer],
  );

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

  // Horário inicial e previsão de término calculados via `timelineCalculator`.
  const startTime = resolveDayStartTime(tasks.length, firstTaskTime);

  const calculatedEndTime = useMemo(
    () => calculateDayEndTime(startTime, totalEstimatedMinutes, tasks.length),
    [startTime, totalEstimatedMinutes, tasks.length],
  );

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
