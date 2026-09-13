// src/hooks/useDayTasks.ts
import { Task } from "@/components/TaskCard/TaskCard";
import { calculateEndTime } from "@/utils/timeUtils";
import { useEffect, useMemo, useState } from "react";

export function useDayTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [manualEndTime, setManualEndTime] = useState("--:--");
  const [isEndTimePickerModalVisible, setIsEndTimePickerModalVisible] =
    useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

  const [firstTaskTime, setFirstTaskTime] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // --- LÓGICA DO CRONÔMETRO (PLAY / PAUSE) ---
  useEffect(() => {
    // Procura se existe alguma tarefa rodando no momento
    const activeTask = tasks.find((t) => t.isRunning);

    if (!activeTask) return;

    // Incrementa 1 segundo a cada 1000ms (1s)
    const interval = setInterval(() => {
      setTasks((prevTasks) =>
        prevTasks.map((task) => {
          if (task.id === activeTask.id) {
            const currentSeconds = (task.executedSeconds || 0) + 1;
            return {
              ...task,
              executedSeconds: currentSeconds,
              // Atualiza os minutos executados a cada 60 segundos acumulados
              executedMinutes: Math.floor(currentSeconds / 60),
            };
          }
          return task;
        }),
      );
    }, 1000);

    // Limpa o intervalo ao pausar, trocar de tarefa ou desmontar o componente
    return () => clearInterval(interval);
  }, [tasks]);

  // Handlers do Modal de Horário
  const handleEditEndTime = () => setIsEndTimePickerModalVisible(true);
  const handleSaveEndTime = (newTime: string) => setManualEndTime(newTime);
  const handleCloseEndTimeModal = () => setIsEndTimePickerModalVisible(false);

  // Controle de Abertura / Fechamento do Modal de Tarefas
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

  // --- REGRAS DE NEGÓCIO SEPARADAS ---

  // 1. Exclusivo para Criar Tarefa
  const handleAddTask = (
    title: string,
    estimatedMinutes: number,
    notes?: string,
  ) => {
    if (tasks.length === 0 && !firstTaskTime) {
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      setFirstTaskTime(currentHHMM);
    }

    const newTask: Task = {
      id: Date.now().toString(),
      title,
      executedMinutes: 0,
      executedSeconds: 0,
      estimatedMinutes,
      notes,
      isRunning: false,
    };

    setTasks((prev) => [...prev, newTask]);
    handleCloseTaskModal();
  };

  // 2. Exclusivo para Atualizar Tarefa Existente
  const handleUpdateTask = (
    title: string,
    estimatedMinutes: number,
    notes?: string,
  ) => {
    if (!editingTask) return;

    setTasks((prev) =>
      prev.map((t) =>
        t.id === editingTask.id ? { ...t, title, estimatedMinutes, notes } : t,
      ),
    );
    handleCloseTaskModal();
  };

  // Ações de Tarefas
  const handleTogglePlay = (id: string) => {
    setTasks((prevTasks) =>
      prevTasks.map((task) => {
        if (task.id === id) {
          return { ...task, isRunning: !task.isRunning };
        }
        // Se der Play em uma tarefa, pausa todas as outras ativas
        return { ...task, isRunning: false };
      }),
    );
  };

  const handlerExecutedMinutes = (id: string, newExecutedMinutes: number) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? {
              ...task,
              executedMinutes: newExecutedMinutes,
              executedSeconds: newExecutedMinutes * 60, // Sincroniza os segundos
            }
          : task,
      ),
    );
  };

  const handleTransferTask = (id: string, newDate: string) => {};

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  // Cálculos de Tempo
  const startTime = firstTaskTime ?? "--:--";

  const totalEstimatedMinutes = useMemo(() => {
    return tasks.reduce((acc, task) => acc + task.estimatedMinutes, 0);
  }, [tasks]);

  const calculatedEndTime = useMemo(() => {
    if (tasks.length === 0) return manualEndTime;
    return calculateEndTime(startTime, totalEstimatedMinutes);
  }, [startTime, totalEstimatedMinutes, tasks.length, manualEndTime]);

  return {
    tasks,
    startTime,
    manualEndTime,
    calculatedEndTime,
    isEndTimePickerModalVisible,
    isTaskModalOpen,
    editingTask,
    handleEditEndTime,
    handleSaveEndTime,
    handleCloseEndTimeModal,
    handleOpenTaskModal,
    handleOpenEditTaskModal,
    handleCloseTaskModal,
    handleAddTask,
    handleUpdateTask,
    handleTogglePlay,
    handlerExecutedMinutes,
    handleTransferTask,
    handleDeleteTask,
  };
}
