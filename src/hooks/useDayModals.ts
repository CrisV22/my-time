// src/hooks/useDayModals.ts

// Hooks do React para memorização de callbacks e estados dos modais da tela do dia.
import { useCallback, useState } from "react";

// Modelo de domínio da tarefa para edição ou registro manual de execução.
import { Task } from "@/domain/task";

/**
 * Gerencia o estado de abertura/fechamento e o item selecionado dos modais
 * da tela do dia (horário final, criação/edição de tarefa, registro manual de
 * tempo e confirmação de exclusão).
 */
export function useDayModals(tasks: readonly Task[]) {
  // Modal de seleção do horário limite manual (`manualEndTime`).
  const [isEndTimePickerModalVisible, setIsEndTimePickerModalVisible] =
    useState(false);

  // Modal de criação/edição de tarefa e tarefa atualmente em edição (`null` = criação).
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Modal de registro manual de tempo de execução e tarefa alvo.
  const [isExecutionModalVisible, setIsExecutionModalVisible] = useState(false);
  const [selectedTaskForLog, setSelectedTaskForLog] = useState<Task | null>(
    null,
  );

  // Tarefa selecionada para confirmação de exclusão (`null` = modal fechado).
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  // --- Controles do modal de horário final ---
  const handleEditEndTime = useCallback(() => {
    setIsEndTimePickerModalVisible(true);
  }, []);

  const handleCloseEndTimeModal = useCallback(() => {
    setIsEndTimePickerModalVisible(false);
  }, []);

  // --- Controles do modal de criação / edição de tarefa ---
  const handleOpenTaskModal = useCallback(() => {
    setEditingTask(null);
    setIsTaskModalOpen(true);
  }, []);

  const handleOpenEditTaskModal = useCallback(
    (id: string) => {
      const taskToEdit = tasks.find((t) => t.id === id);
      if (taskToEdit) {
        setEditingTask(taskToEdit);
        setIsTaskModalOpen(true);
      }
    },
    [tasks],
  );

  const handleCloseTaskModal = useCallback(() => {
    setIsTaskModalOpen(false);
    setEditingTask(null);
  }, []);

  // --- Controles do modal de registro manual de execução ---
  const handleOpenExecutionModal = useCallback(
    (id: string) => {
      const task = tasks.find((t) => t.id === id);
      if (task) {
        setSelectedTaskForLog(task);
        setIsExecutionModalVisible(true);
      }
    },
    [tasks],
  );

  const handleCloseExecutionModal = useCallback(() => {
    setIsExecutionModalVisible(false);
    setSelectedTaskForLog(null);
  }, []);

  // --- Controles do modal de confirmação de exclusão ---
  const handleOpenDeleteModal = useCallback(
    (id: string) => {
      const target = tasks.find((t) => t.id === id);
      if (target) {
        setTaskToDelete(target);
      }
    },
    [tasks],
  );

  const handleCloseDeleteModal = useCallback(() => {
    setTaskToDelete(null);
  }, []);

  return {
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
  };
}
