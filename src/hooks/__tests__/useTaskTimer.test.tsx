// src/hooks/__tests__/useTaskTimer.test.tsx

// Funções do Jest para estruturar suítes, casos de teste e asserções.
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";

// `act` do `@testing-library/react-native` para envolver atualizações de estado e timers.
import { act } from "@testing-library/react-native";

// Tipo de domínio da tarefa.
import { Task } from "@/domain/task";

// Factory compartilhada de `Task` para testes.
import { createTask } from "@/test-utils/taskFactory";

// Harness de montagem do `useTaskTimer`.
import { renderTimerHook } from "@/hooks/__tests__/renderTimerHook";

describe("useTaskTimer (contratos de orquestração)", () => {
  beforeEach(() => {
    // Isola timers globais entre testes sem depender de cálculo de tempo acumulado.
    jest.useFakeTimers();
  });

  afterEach(() => {
    // Limpa intervalos pendentes e restaura timers reais ao fim de cada teste.
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("não cria intervalo quando nenhuma tarefa está rodando", async () => {
    const setIntervalSpy = jest.spyOn(globalThis, "setInterval");
    const task = createTask({ isRunning: false });

    const { getApi, unmount } = await renderTimerHook([task]);

    expect(getApi().hasRunningTask).toBe(false);
    expect(setIntervalSpy).not.toHaveBeenCalled();

    await act(async () => {
      await unmount();
    });
    setIntervalSpy.mockRestore();
  });

  it("cria intervalo ao iniciar uma tarefa e limpa ao desmontar", async () => {
    const setIntervalSpy = jest.spyOn(globalThis, "setInterval");
    const clearIntervalSpy = jest.spyOn(globalThis, "clearInterval");
    const task = createTask({ id: "task-1", isRunning: false });

    const { getApi, getTasks, unmount } = await renderTimerHook([task]);

    await act(async () => {
      getApi().startTimer("task-1");
    });

    expect(getTasks()[0].isRunning).toBe(true);
    expect(setIntervalSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      await unmount();
    });

    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
    setIntervalSpy.mockRestore();
    clearIntervalSpy.mockRestore();
  });

  it("atualiza os segundos decorridos a cada tick e consolida o tempo ao pausar", async () => {
    // Fixa um instante inicial determinístico para validar `Date.now()` junto com `advanceTimersByTime`.
    jest.setSystemTime(new Date("2026-12-12T10:00:00.000Z"));
    const task = createTask({
      id: "task-1",
      isRunning: false,
      executedSeconds: 0,
      executedMinutes: 0,
    });

    const { getApi, getTasks, unmount } = await renderTimerHook([task]);

    await act(async () => {
      getApi().startTimer("task-1");
    });

    // Avança 25 segundos em ticks de 1s.
    await act(async () => {
      jest.advanceTimersByTime(25_000);
    });

    expect(getTasks()[0].executedSeconds).toBe(25);
    expect(getTasks()[0].executedMinutes).toBe(0);

    // Pausa e garante que os 25s (< 60s) permanecem consolidados sem resetar.
    await act(async () => {
      getApi().pauseTimer("task-1");
    });

    expect(getTasks()[0]).toMatchObject({
      isRunning: false,
      startedAt: null,
      executedSeconds: 25,
      executedMinutes: 0,
    });

    await act(async () => {
      await unmount();
    });
  });

  it("pausa a tarefa ativa anterior e dispara onTaskPause e onTaskStart ao iniciar outra tarefa", async () => {
    const onTaskStart = jest.fn<(task: Task) => void>();
    const onTaskPause = jest.fn<(task: Task) => void>();

    const taskA = createTask({ id: "task-a", title: "Tarefa A" });
    const taskB = createTask({ id: "task-b", title: "Tarefa B" });

    const { getApi, getTasks, unmount } = await renderTimerHook(
      [taskA, taskB],
      {
        onTaskStart,
        onTaskPause,
      },
    );

    // Inicia Tarefa A.
    await act(async () => {
      getApi().startTimer("task-a");
    });

    expect(onTaskStart).toHaveBeenCalledTimes(1);
    expect(onTaskStart).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "task-a", isRunning: true }),
    );

    // Ao iniciar Tarefa B, Tarefa A deve ser pausada e `onTaskPause` notificado antes de `onTaskStart`.
    await act(async () => {
      getApi().startTimer("task-b");
    });

    const updatedA = getTasks().find((t) => t.id === "task-a");
    const updatedB = getTasks().find((t) => t.id === "task-b");

    expect(updatedA?.isRunning).toBe(false);
    expect(updatedA?.startedAt).toBeNull();
    expect(updatedB?.isRunning).toBe(true);

    expect(onTaskPause).toHaveBeenCalledTimes(1);
    expect(onTaskPause).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "task-a",
        isRunning: false,
        startedAt: null,
      }),
    );
    expect(onTaskStart).toHaveBeenCalledTimes(2);
    expect(onTaskStart).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "task-b", isRunning: true }),
    );

    await act(async () => {
      await unmount();
    });
  });

  it("alterna entre iniciar e pausar via toggleTimer disparando callbacks correspondentes", async () => {
    const onTaskStart = jest.fn<(task: Task) => void>();
    const onTaskPause = jest.fn<(task: Task) => void>();
    const task = createTask({ id: "task-1", isRunning: false });

    const { getApi, getTasks, unmount } = await renderTimerHook([task], {
      onTaskStart,
      onTaskPause,
    });

    // Primeiro toggle: inicia.
    await act(async () => {
      getApi().toggleTimer("task-1");
    });
    expect(getTasks()[0].isRunning).toBe(true);
    expect(onTaskStart).toHaveBeenCalledTimes(1);

    // Segundo toggle: pausa.
    await act(async () => {
      getApi().toggleTimer("task-1");
    });
    expect(getTasks()[0].isRunning).toBe(false);
    expect(getTasks()[0].startedAt).toBeNull();
    expect(onTaskPause).toHaveBeenCalledTimes(1);

    await act(async () => {
      await unmount();
    });
  });

  it("ignora chamadas inválidas de startTimer e pauseTimer sem disparar callbacks", async () => {
    const onTaskStart = jest.fn<(task: Task) => void>();
    const onTaskPause = jest.fn<(task: Task) => void>();
    const stoppedTask = createTask({ id: "task-1", isRunning: false });

    const { getApi, unmount } = await renderTimerHook([stoppedTask], {
      onTaskStart,
      onTaskPause,
    });

    // Pausar tarefa já parada não dispara `onTaskPause`.
    await act(async () => {
      getApi().pauseTimer("task-1");
    });
    expect(onTaskPause).not.toHaveBeenCalled();

    // Iniciar tarefa inexistente não dispara `onTaskStart`.
    await act(async () => {
      getApi().startTimer("inexistente");
    });
    expect(onTaskStart).not.toHaveBeenCalled();

    await act(async () => {
      await unmount();
    });
  });

  it("dispara onTaskAlarm apenas uma vez ao exceder a estimativa, mesmo após pausar e retomar", async () => {
    jest.setSystemTime(new Date("2026-12-12T10:00:00.000Z"));
    const onTaskAlarm = jest.fn<(task: Task) => void>();
    const task = createTask({
      id: "task-alarm",
      estimatedMinutes: 1,
      executedMinutes: 0,
      executedSeconds: 0,
      isRunning: false,
      startedAt: null,
      alarmTriggered: false,
    });

    const { getApi, unmount } = await renderTimerHook([task], {
      onTaskAlarm,
    });

    await act(async () => {
      getApi().startTimer("task-alarm");
    });

    await act(async () => {
      jest.advanceTimersByTime(61_000);
    });
    expect(onTaskAlarm).toHaveBeenCalledTimes(1);
    expect(onTaskAlarm.mock.calls[0]?.[0]).toMatchObject({
      id: "task-alarm",
      alarmTriggered: true,
    });

    await act(async () => {
      getApi().pauseTimer("task-alarm");
    });
    await act(async () => {
      getApi().startTimer("task-alarm");
      jest.advanceTimersByTime(10_000);
    });

    expect(onTaskAlarm).toHaveBeenCalledTimes(1);

    await act(async () => {
      await unmount();
    });
  });
});
