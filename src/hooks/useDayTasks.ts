// src/hooks/useDayTasks.ts
import { Task } from "@/components/TaskCard/TaskCard";
import { TaskEntity, taskRepository } from "@/database/taskRepository";
import { addMinutesToTime } from "@/utils/timeUtils";
import { useEffect, useMemo, useState } from "react";

// Converte do formato do SQLite (TaskEntity) para o formato da Interface (Task)
const mapEntityToTask = (entity: TaskEntity): Task => ({
  id: entity.id,
  title: entity.title,
  estimatedMinutes: Number(entity.estimated_minutes) || 0,
  executedMinutes: Number(entity.executed_minutes) || 0,
  executedSeconds: Number(entity.executed_minutes) * 60 || 0,
  notes: "",
  isRunning: false,
});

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
        setTasks(mappedTasks);
        setManualEndTime(savedEndTime);

        // Se já existem tarefas no dia ao entrar na tela, definimos o startTime inicial
        if (mappedTasks.length > 0) {
          // Tenta buscar o horário de início salvo para esse dia específico
          const savedFirstTime = await taskRepository.getSetting(
            `firstTaskTime_${selectedDate}`,
            "",
          );

          if (savedFirstTime) {
            setFirstTaskTime(savedFirstTime);
          } else {
            // Caso seja um dia antigo sem registro de horário inicial, usa "08:00" como padrão
            setFirstTaskTime("08:00");
          }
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
    if (!activeTask) return;

    const interval = setInterval(() => {
      setTasks((prevTasks) =>
        prevTasks.map((task) => {
          if (task.id === activeTask.id) {
            const currentSeconds = (task.executedSeconds || 0) + 1;
            const newExecutedMinutes = Math.floor(currentSeconds / 60);

            // Atualiza no banco SQLite quando completa 1 minuto novo
            if (newExecutedMinutes !== task.executedMinutes) {
              taskRepository.saveTask({
                id: task.id,
                date: selectedDate,
                title: task.title,
                estimated_minutes: task.estimatedMinutes,
                executed_minutes: newExecutedMinutes,
                overdue_minutes: Math.max(
                  0,
                  newExecutedMinutes - task.estimatedMinutes,
                ),
                status: "IN_PROGRESS",
              });
            }

            return {
              ...task,
              executedSeconds: currentSeconds,
              executedMinutes: newExecutedMinutes,
            };
          }
          return task;
        }),
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [tasks, selectedDate]);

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

  const handleTogglePlay = (id: string) => {
    setTasks((prevTasks) =>
      prevTasks.map((task) => ({
        ...task,
        isRunning: task.id === id ? !task.isRunning : false,
      })),
    );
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
