// src/hooks/__tests__/renderTimerHook.tsx

// Hook do React usado no estado auxiliar de teste do hook.
import { useState } from "react";

// Utilitários oficiais do `@testing-library/react-native` para testar hooks.
import { act, renderHook } from "@testing-library/react-native";

// Modelo de domínio da tarefa.
import { Task } from "@/domain/task";

// Hook sob teste.
import { useTaskTimer } from "@/hooks/useTaskTimer";

// Callbacks opcionais para observar notificações de início, pausa e alarme nos testes.
export interface TimerHookCallbacks {
  onTaskStart?: (task: Task) => void | Promise<void>;
  onTaskPause?: (task: Task) => void | Promise<void>;
  onTaskAlarm?: (task: Task) => void | Promise<void>;
}

/**
 * Monta o `useTaskTimer` conectado a um estado local de `Task[]`
 * via `@testing-library/react-native` para validar contratos de orquestração.
 */
export async function renderTimerHook(
  initialTasks: Task[],
  callbacks: TimerHookCallbacks = {},
) {
  let currentTasks = initialTasks;
  let latestApi: ReturnType<typeof useTaskTimer> | null = null;

  const hookResult = await renderHook(
    ({ startTasks }: { startTasks: Task[] }) => {
      const [tasks, setTasks] = useState<Task[]>(startTasks);
      currentTasks = tasks;

      const api = useTaskTimer({
        tasks,
        onUpdateTasks: setTasks,
        onTaskStart: callbacks.onTaskStart,
        onTaskPause: callbacks.onTaskPause,
        onTaskAlarm: callbacks.onTaskAlarm,
      });

      latestApi = api;
      return api;
    },
    { initialProps: { startTasks: initialTasks } },
  );

  // Garante que efeitos iniciais do hook sejam processados antes dos comandos.
  await act(async () => {});

  const getApi = () => {
    const resolved = hookResult.result?.current ?? latestApi;
    if (!resolved) {
      throw new Error("API do hook `useTaskTimer` ainda não está disponível.");
    }
    return resolved;
  };

  return {
    getApi,
    result: hookResult.result,
    rerender: hookResult.rerender,
    unmount: hookResult.unmount,
    getTasks: () => currentTasks,
  };
}
