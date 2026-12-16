// src/hooks/useDayController.ts

// Hooks do React para memorização de callbacks, ciclo de vida, estado e ref.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// Tipos de domínio da tarefa.
import { TASK_STATUS, Task } from "@/domain/task";

// Funções puras para cálculos da linha do tempo, horário inicial e previsão de término.
import {
  calculateDayEndTime,
  calculateDayTimelineMetrics,
  resolveDayStartTime,
} from "@/domain/timelineCalculator";

// Sub-hook especializado nos estados e ações dos modais da tela do dia.
import { useDayModals } from "@/hooks/useDayModals";

// Hook especializado na orquestração do cronômetro (intervalo de 1s, exclusividade e callbacks).
import { useTaskTimer } from "@/hooks/useTaskTimer";

// Casos de uso e persistência das tarefas e configurações do dia.
import {
  addManualTaskExecutionTime,
  createDayTask,
  deleteDayTask,
  loadDaySession,
  persistDayTask,
  saveDayManualEndTime,
  updateDayTask,
} from "@/services/taskService";

/**
 * Hook coordenador das tarefas, métricas e ações de um dia, delegando o cronômetro
 * ao `useTaskTimer`, a linha do tempo ao `timelineCalculator`, a persistência ao
 * `taskService` e os modais ao `useDayModals`.
 */
export function useDayController(selectedDate: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [manualEndTime, setManualEndTime] = useState("22:00");
  const [isLoading, setIsLoading] = useState(true);
  const [firstTaskTime, setFirstTaskTime] = useState<string | null>(null);

  // Ref para evitar atualização de estado se o hook desmontar durante o carregamento.
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const {
    isEndTimePickerModalVisible,
    handleEditEndTime,
    handleCloseEndTimeModal,
    isTaskModalOpen,
    editingTask,
    handleOpenTaskModal,
    handleOpenEditTaskModal,
    handleCloseTaskModal,
    isExecutionModalVisible,
    selectedTaskForLog,
    handleOpenExecutionModal,
    handleCloseExecutionModal,
    taskToDelete,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
  } = useDayModals(tasks);

  // 1. CARREGAMENTO INICIAL DO DIA VIA `taskService`
  useEffect(() => {
    if (!selectedDate) return;

    let isCancelled = false;

    async function loadData() {
      setIsLoading(true);
      try {
        const session = await loadDaySession(selectedDate);

        if (isCancelled || !isMountedRef.current) return;

        setTasks(session.tasks);
        setManualEndTime(session.manualEndTime);
        setFirstTaskTime(session.firstTaskTime);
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
  }, [selectedDate]);

  // Callbacks de persistência disparados pelo `useTaskTimer` apenas em início e pausa.
  const handleTaskStart = useCallback(
    async (startedTask: Task) => {
      if (!selectedDate) return;
      await persistDayTask(selectedDate, startedTask, TASK_STATUS.IN_PROGRESS);
    },
    [selectedDate],
  );

  const handleTaskPause = useCallback(
    async (pausedTask: Task) => {
      if (!selectedDate) return;
      await persistDayTask(selectedDate, pausedTask, TASK_STATUS.IN_PROGRESS);
    },
    [selectedDate],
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

  // 4. AÇÕES E HANDLERS DELEGADOS AO `taskService`

  const handleSaveEndTime = async (newTime: string) => {
    setManualEndTime(newTime);
    handleCloseEndTimeModal();
    await saveDayManualEndTime(newTime);
  };

  const handleAddTask = async (
    title: string,
    estimatedMinutes: number,
    notes?: string,
  ) => {
    const { task: newTask, firstTaskTime: createdFirstTaskTime } =
      await createDayTask({
        date: selectedDate,
        existingTasksCount: tasks.length,
        title,
        estimatedMinutes,
        notes,
      });

    if (createdFirstTaskTime) {
      setFirstTaskTime(createdFirstTaskTime);
    }

    setTasks((prev) => [...prev, newTask]);
    handleCloseTaskModal();
  };

  const handleUpdateTask = async (
    title: string,
    estimatedMinutes: number,
    notes?: string,
  ) => {
    if (!editingTask) return;

    const updatedTask = await updateDayTask(selectedDate, editingTask, {
      title,
      estimatedMinutes,
      notes,
    });

    setTasks((prev) =>
      prev.map((t) => (t.id === editingTask.id ? updatedTask : t)),
    );
    handleCloseTaskModal();
  };

  const handleDeleteTask = useCallback(
    async (id: string) => {
      const updatedTasks = tasks.filter((task) => task.id !== id);
      const { shouldClearFirstTaskTime } = await deleteDayTask(
        selectedDate,
        id,
        updatedTasks.length,
      );

      setTasks(updatedTasks);

      if (shouldClearFirstTaskTime) {
        setFirstTaskTime(null);
      }
    },
    [tasks, selectedDate],
  );

  const handleConfirmDeleteTask = useCallback(async () => {
    if (!taskToDelete) return;

    const targetId = taskToDelete.id;
    handleCloseDeleteModal();
    await handleDeleteTask(targetId);
  }, [taskToDelete, handleCloseDeleteModal, handleDeleteTask]);

  const handleSaveExecutionTime = async (addedMinutes: number) => {
    if (!selectedTaskForLog) return;

    const updatedTask = await addManualTaskExecutionTime(
      selectedDate,
      selectedTaskForLog,
      addedMinutes,
    );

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
    taskToDelete,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleConfirmDeleteTask,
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
