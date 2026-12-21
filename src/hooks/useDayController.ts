// src/hooks/useDayController.ts

// Hooks do React para memorização de callbacks, ciclo de vida, estado e ref.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// API de ciclo de vida da aplicação para reconciliar tarefas ao voltar do segundo plano.
import { AppState } from "react-native";

// Repositório padrão de persistência para chamadas explícitas com sincronização.
import { taskRepository } from "@/database/taskRepository";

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

// Hook especializado na orquestração do cronômetro (intervalo de 1s, exclusividade, alarme e callbacks).
import { useTaskTimer } from "@/hooks/useTaskTimer";

// Serviço de agendamento nativo de notificações para sincronizar início, pausa e excessos.
import { alarmSchedulerService } from "@/services/alarmSchedulerService";

// Serviço isolado de alarme (vibração/áudio) para não acoplar efeitos nativos ao domínio ou hooks.
import { AlarmService, createAlarmService } from "@/services/alarmService";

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

// Instância padrão do serviço de alarme; pode ser substituída em testes via parâmetro opcional.
const defaultAlarmService: AlarmService = createAlarmService();

/**
 * Hook coordenador das tarefas, métricas e ações de um dia, delegando o cronômetro
 * ao `useTaskTimer`, a linha do tempo ao `timelineCalculator`, a persistência ao
 * `taskService`, o alarme ao `alarmService` e os modais ao `useDayModals`.
 */
export function useDayController(
  selectedDate: string,
  alarmService: AlarmService = defaultAlarmService,
) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [manualEndTime, setManualEndTime] = useState("22:00");
  const [isLoading, setIsLoading] = useState(true);
  const [firstTaskTime, setFirstTaskTime] = useState<string | null>(null);
  // Armazena a tarefa que disparou o alarme mais recente para permitir exibir/silenciar aviso na UI.
  const [activeAlarmTask, setActiveAlarmTask] = useState<Task | null>(null);

  // Ref para evitar atualização de estado se o hook desmontar durante o carregamento.
  const isMountedRef = useRef(true);

  // Ref espelho de `activeAlarmTask` para consultar o modal atual dentro do listener de `AppState`
  // sem recriar a subscrição a cada alteração de alarme.
  const activeAlarmTaskRef = useRef<Task | null>(null);
  activeAlarmTaskRef.current = activeAlarmTask;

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

  // Reconcilia tempos, `alarmTriggered` e notificações ao regressar do segundo plano ou ecrã bloqueado.
  useEffect(() => {
    if (!selectedDate) return;

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState !== "active") return;

      void (async () => {
        try {
          const session = await loadDaySession(selectedDate);
          if (!isMountedRef.current) return;

          setTasks(session.tasks);
          setManualEndTime(session.manualEndTime);
          setFirstTaskTime(session.firstTaskTime);

          // Se alguma tarefa em execução estourou fora da app e ainda não há modal aberto,
          // expõe o aviso sincronizado sem disparar áudio duplicado do `expo-audio`.
          const exceededTask = session.tasks.find(
            (task) => task.isRunning && task.alarmTriggered,
          );

          if (exceededTask && !activeAlarmTaskRef.current) {
            setActiveAlarmTask(exceededTask);
          }
        } catch (error) {
          if (__DEV__) {
            console.warn(
              "[useDayController] Falha ao reconciliar sessão no AppState:",
              error,
            );
          }
        }
      })();
    });

    return () => {
      subscription.remove();
    };
  }, [selectedDate]);

  // Callbacks de persistência disparados pelo `useTaskTimer` apenas em início e pausa.
  const handleTaskStart = useCallback(
    async (startedTask: Task) => {
      if (!selectedDate) return;
      // Solicita sincronização nativa para agendar a notificação de excesso deste ciclo.
      await persistDayTask(
        selectedDate,
        startedTask,
        TASK_STATUS.IN_PROGRESS,
        taskRepository,
        alarmSchedulerService,
        true,
      );
    },
    [selectedDate],
  );

  const handleTaskPause = useCallback(
    async (pausedTask: Task) => {
      if (!selectedDate) return;
      // Solicita sincronização nativa para cancelar qualquer notificação pendente ao pausar.
      await persistDayTask(
        selectedDate,
        pausedTask,
        TASK_STATUS.IN_PROGRESS,
        taskRepository,
        alarmSchedulerService,
        true,
      );
    },
    [selectedDate],
  );

  // Disparado uma única vez quando a tarefa atinge a estimativa e `alarmTriggered` vira `true`.
  const handleTaskAlarm = useCallback(
    async (alarmedTask: Task) => {
      if (!isMountedRef.current) return;

      setActiveAlarmTask(alarmedTask);

      try {
        await alarmService.triggerTaskAlarm(alarmedTask);
      } catch (error) {
        if (__DEV__) {
          console.warn(
            "[useDayController] Falha ao disparar alarme nativo:",
            error,
          );
        }
      }

      if (selectedDate) {
        await persistDayTask(
          selectedDate,
          alarmedTask,
          TASK_STATUS.IN_PROGRESS,
        );
      }
    },
    [alarmService, selectedDate],
  );

  // Permite silenciar o alarme ativo sem interromper o cronômetro da tarefa.
  const handleDismissAlarm = useCallback(async () => {
    setActiveAlarmTask(null);
    await alarmService.stopAlarm();
  }, [alarmService]);

  // 2. ORQUESTRAÇÃO DO CRONÔMETRO DELEGADA AO `useTaskTimer`
  const { toggleTimer } = useTaskTimer({
    tasks,
    onUpdateTasks: setTasks,
    onTaskStart: handleTaskStart,
    onTaskPause: handleTaskPause,
    onTaskAlarm: handleTaskAlarm,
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

  // Delega o cálculo de rearme de `alarmTriggered` ao `updateDayTask` para evitar regra duplicada no hook.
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

      // Se a tarefa em alarme foi excluída, encerra o aviso para não ficar preso na tela.
      if (activeAlarmTask?.id === id) {
        setActiveAlarmTask(null);
        await alarmService.stopAlarm();
      }

      if (shouldClearFirstTaskTime) {
        setFirstTaskTime(null);
      }
    },
    [tasks, selectedDate, activeAlarmTask, alarmService],
  );

  const handleConfirmDeleteTask = useCallback(async () => {
    if (!taskToDelete) return;

    const targetId = taskToDelete.id;
    handleCloseDeleteModal();
    await handleDeleteTask(targetId);
  }, [taskToDelete, handleCloseDeleteModal, handleDeleteTask]);

  const handleSaveExecutionTime = async (addedMinutes: number) => {
    if (!selectedTaskForLog) return;

    const { task: updatedTask, shouldTriggerAlarm } =
      await addManualTaskExecutionTime(
        selectedDate,
        selectedTaskForLog,
        addedMinutes,
      );

    setTasks((prevTasks) =>
      prevTasks.map((t) => (t.id === selectedTaskForLog.id ? updatedTask : t)),
    );

    handleCloseExecutionModal();

    // Dispara o feedback em foreground apenas quando o log manual cruza a estimativa neste ciclo.
    if (shouldTriggerAlarm) {
      setActiveAlarmTask(updatedTask);
      await alarmService.triggerTaskAlarm(updatedTask);
    }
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
    activeAlarmTask,
    handleDismissAlarm,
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
