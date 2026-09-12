// src/hooks/useDayTasks.ts
import { Task } from "@/components/TaskCard/TaskCard";
import { calculateEndTime } from "@/utils/timeUtils";
import { useMemo, useState } from "react";

export function useDayTasks() {
  const [manualEndTime, setManualEndTime] = useState("--:--");
  const [isEndTimePickerModalVisible, setIsEndTimePickerModalVisible] =
    useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [firstTaskTime, setFirstTaskTime] = useState<string | null>(null);

  // Handlers do Modal de Horário
  const handleEditEndTime = () => setIsEndTimePickerModalVisible(true);
  const handleSaveEndTime = (newTime: string) => setManualEndTime(newTime);
  const handleCloseEndTimeModal = () => setIsEndTimePickerModalVisible(false);

  // Handlers do Modal de Tarefa
  const handleOpenCreateTaskModal = () => setIsCreateTaskModalOpen(true);
  const handleCloseCreateTaskModal = () => setIsCreateTaskModalOpen(false);

  const handleAddTask = (title: string, estimatedMinutes: number) => {
    if (tasks.length === 0 && !firstTaskTime) {
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      setFirstTaskTime(currentHHMM);
    }

    const newTask: Task = {
      id: Date.now().toString(),
      title,
      executedMinutes: 0,
      estimatedMinutes,
      isRunning: false,
    };

    setTasks((prev) => [...prev, newTask]);
  };

  const handleTogglePlay = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, isRunning: !task.isRunning } : task,
      ),
    );
  };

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
    isCreateTaskModalOpen,
    handleEditEndTime,
    handleSaveEndTime,
    handleCloseEndTimeModal,
    handleOpenCreateTaskModal,
    handleCloseCreateTaskModal,
    handleAddTask,
    handleTogglePlay,
    handleDeleteTask,
  };
}
