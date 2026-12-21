// src/hooks/useTaskTimer.ts

// Hooks do React para memorização de callbacks, efeitos colaterais e referências mutáveis.
import { useCallback, useEffect, useRef } from "react";

// Tipo de domínio que representa uma tarefa na aplicação.
import { Task } from "@/domain/task";

// Funções puras de regra de negócio do cronômetro e verificação de alarme.
import {
  pauseTaskTimer,
  shouldTriggerTaskAlarm,
  startTaskTimer,
  syncTaskTimer,
} from "@/domain/taskTimer";

// Parâmetros esperados pelo hook `useTaskTimer`.
// Isolar os callbacks de persistência e alarme permite que este hook gerencie o tempo
// sem conhecer SQLite, áudio ou detalhes de armazenamento.
interface UseTaskTimerParams {
  tasks: Task[];
  onUpdateTasks: (updater: (prevTasks: Task[]) => Task[]) => void;
  onTaskPause?: (task: Task) => void | Promise<void>;
  onTaskStart?: (task: Task) => void | Promise<void>;
  onTaskAlarm?: (task: Task) => void | Promise<void>;
}

/**
 * Hook responsável por orquestrar o cronômetro das tarefas:
 * - Atualiza o tempo decorrido a cada 1 segundo enquanto houver tarefa ativa.
 * - Garante que apenas uma tarefa fique em execução por vez (pausando a anterior ao iniciar outra).
 * - Dispara `onTaskAlarm` uma única vez quando a tarefa atinge a estimativa.
 * - Notifica os callbacks externos (`onTaskStart`, `onTaskPause`) nos eventos de início e pausa.
 */
export function useTaskTimer({
  tasks,
  onUpdateTasks,
  onTaskPause,
  onTaskStart,
  onTaskAlarm,
}: UseTaskTimerParams) {
  // Indica se existe ao menos uma tarefa com o cronômetro ativo no momento.
  const hasRunningTask = tasks.some((task) => task.isRunning);

  // Mantém uma referência sempre atualizada da lista de tarefas.
  // Isso permite ler o estado mais recente dentro dos handlers sem recriar callbacks a cada segundo.
  const tasksRef = useRef<Task[]>(tasks);
  tasksRef.current = tasks;

  // Mantém o callback de alarme em ref para não reiniciar o `setInterval` caso a função mude de referência.
  const onTaskAlarmRef = useRef(onTaskAlarm);
  onTaskAlarmRef.current = onTaskAlarm;

  // 1. CICLO DE ATUALIZAÇÃO PERIÓDICA (1 SEGUNDO)
  useEffect(() => {
    // Se nenhuma tarefa está rodando, não cria intervalo desnecessário.
    if (!hasRunningTask) {
      return;
    }

    const intervalId = setInterval(() => {
      const now = Date.now();
      // Coleta tarefas que acabaram de atingir a meta para disparar o efeito colateral fora do updater.
      const triggeredTasks: Task[] = [];

      // Atualiza apenas o estado em memória a cada segundo, sem disparar persistência no tick.
      onUpdateTasks((prevTasks) => {
        const nextTasks = prevTasks.map((task) => {
          if (!task.isRunning) {
            return task;
          }

          const syncedTask = syncTaskTimer(task, now);

          // Se atingiu a estimativa e o alarme ainda não tocou, marca `alarmTriggered: true`
          // para que o contador continue rodando sem repetir o alerta.
          if (shouldTriggerTaskAlarm(syncedTask, now)) {
            const alarmedTask: Task = {
              ...syncedTask,
              alarmTriggered: true,
            };
            triggeredTasks.push(alarmedTask);
            return alarmedTask;
          }

          return syncedTask;
        });

        // Mantém `tasksRef` alinhado mesmo antes do próximo ciclo de renderização.
        tasksRef.current = nextTasks;
        return nextTasks;
      });

      // Notifica o alarme fora do `onUpdateTasks` para evitar disparo duplicado em StrictMode.
      if (triggeredTasks.length > 0 && onTaskAlarmRef.current) {
        for (const alarmedTask of triggeredTasks) {
          void onTaskAlarmRef.current(alarmedTask);
        }
      }
    }, 1000);

    // Limpa o intervalo ao pausar todas as tarefas ou desmontar o componente.
    return () => clearInterval(intervalId);
  }, [hasRunningTask, onUpdateTasks]);

  // 2. INICIAR UMA TAREFA (PAUSANDO QUALQUER OUTRA QUE ESTEJA ATIVA)
  const startTimer = useCallback(
    (taskId: string) => {
      const currentTasks = tasksRef.current;
      const targetTask = currentTasks.find((task) => task.id === taskId);

      // Early return: se a tarefa não existe ou já está rodando, não faz nada.
      if (!targetTask || targetTask.isRunning) {
        return;
      }

      const now = Date.now();

      // Verifica se existe outra tarefa rodando no momento para pausá-la no mesmo instante `now`.
      const previousRunningTask = currentTasks.find(
        (task) => task.id !== taskId && task.isRunning,
      );

      const pausedPreviousTask = previousRunningTask
        ? pauseTaskTimer(previousRunningTask, now)
        : null;

      const startedTargetTask = startTaskTimer(targetTask, now);

      // Atualiza o estado de forma pura (sem efeitos colaterais dentro do `map`).
      onUpdateTasks((prevTasks) => {
        const nextTasks = prevTasks.map((task) => {
          if (task.id === startedTargetTask.id) {
            return startedTargetTask;
          }
          // Aviso do SonarQube não será resolvido porque assim o código fica mais claro
          if (pausedPreviousTask && task.id === pausedPreviousTask.id) {
            return pausedPreviousTask;
          }
          return task;
        });
        tasksRef.current = nextTasks;
        return nextTasks;
      });

      // Notifica os callbacks de persistência na ordem correta (pausa anterior -> inicia nova).
      if (pausedPreviousTask && onTaskPause) {
        void onTaskPause(pausedPreviousTask);
      }
      if (onTaskStart) {
        void onTaskStart(startedTargetTask);
      }
    },
    [onUpdateTasks, onTaskPause, onTaskStart],
  );

  // 3. PAUSAR UMA TAREFA EM EXECUÇÃO
  const pauseTimer = useCallback(
    (taskId: string) => {
      const targetTask = tasksRef.current.find((task) => task.id === taskId);

      // Early return: só pausa se a tarefa existir e estiver rodando.
      // Aviso do SonarQube não será resolvido porque assim o código fica mais claro
      if (!targetTask || !targetTask.isRunning) {
        return;
      }

      const now = Date.now();
      const pausedTask = pauseTaskTimer(targetTask, now);

      onUpdateTasks((prevTasks) => {
        const nextTasks = prevTasks.map((task) =>
          task.id === taskId ? pausedTask : task,
        );
        tasksRef.current = nextTasks;
        return nextTasks;
      });

      if (onTaskPause) {
        void onTaskPause(pausedTask);
      }
    },
    [onUpdateTasks, onTaskPause],
  );

  // 4. ALTERNAR ENTRE INICIAR E PAUSAR
  const toggleTimer = useCallback(
    (taskId: string) => {
      const targetTask = tasksRef.current.find((task) => task.id === taskId);
      if (!targetTask) {
        return;
      }

      if (targetTask.isRunning) {
        pauseTimer(taskId);
        return;
      }

      startTimer(taskId);
    },
    [pauseTimer, startTimer],
  );

  return {
    hasRunningTask,
    startTimer,
    pauseTimer,
    toggleTimer,
  };
}
