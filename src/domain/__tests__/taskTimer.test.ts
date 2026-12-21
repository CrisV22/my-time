// src/domain/__tests__/taskTimer.test.ts

// Funções do Jest para estruturar suítes, casos de teste e asserções.
// import { describe, expect, it } from "@jest/globals";

// Funções puras de regra de negócio do cronômetro e verificação de alarme.
import {
  getEstimatedSeconds,
  getTotalElapsedSeconds,
  pauseTaskTimer,
  shouldTriggerTaskAlarm,
  startTaskTimer,
  syncTaskTimer,
  toggleTaskTimer,
} from "@/domain/taskTimer";

// Factory compartilhada de tarefas para os testes.
import { createTask } from "@/test-utils/taskFactory";

describe("taskTimer (regras puras de domínio)", () => {
  it("calcula tempo total acumulado quando tarefa está parada", () => {
    const task = createTask({
      isRunning: false,
      startedAt: null,
      executedSeconds: 185,
      executedMinutes: 3,
    });

    expect(getTotalElapsedSeconds(task, 1_700_000_000_000)).toBe(185);
  });

  it("calcula tempo decorrido a partir do startedAt virtual quando rodando", () => {
    // Tarefa já tinha 120s acumulados e iniciou virtualmente 120s antes de `startedAt`.
    const startedAt = 1_700_000_000_000;
    const virtualStartedAt = startedAt - 120_000;
    const now = startedAt + 45_000; // +45s após o play atual -> 165s no total.

    const task = createTask({
      isRunning: true,
      startedAt: virtualStartedAt,
      executedSeconds: 120,
      executedMinutes: 2,
    });

    expect(getTotalElapsedSeconds(task, now)).toBe(165);
  });

  it("inicia tarefa empurrando startedAt para trás com o tempo já acumulado (virtualStartedAt)", () => {
    const now = 1_700_000_000_000;
    const stoppedTask = createTask({
      isRunning: false,
      startedAt: null,
      executedSeconds: 300, // 5 min anteriores
      executedMinutes: 5,
    });

    const started = startTaskTimer(stoppedTask, now);

    expect(started).toEqual({
      ...stoppedTask,
      isRunning: true,
      startedAt: now - 300_000,
      executedSeconds: 300,
      executedMinutes: 5,
    });
  });

  it("pausa tarefa consolidando tempo total e zerando startedAt", () => {
    const now = 1_700_000_000_000;
    // Já havia 300s (5 min) acumulados e rodou mais 600s (10 min) -> 900s (15 min).
    const virtualStartedAt = now - 900_000;
    const runningTask = createTask({
      isRunning: true,
      startedAt: virtualStartedAt,
      executedSeconds: 300,
      executedMinutes: 5,
    });

    const paused = pauseTaskTimer(runningTask, now);

    expect(paused).toEqual({
      ...runningTask,
      isRunning: false,
      startedAt: null,
      executedSeconds: 900,
      executedMinutes: 15,
    });
  });

  it("preserva frações de minuto (< 60s) ao pausar antes de fechar 1 minuto", () => {
    const t0 = 1_700_000_000_000;
    const initialTask = createTask({
      isRunning: false,
      startedAt: null,
      executedSeconds: 0,
      executedMinutes: 0,
    });

    const started = startTaskTimer(initialTask, t0);
    // Pausa após 25 segundos: não deve perder os 25s nem arredondar para 0 sem registro.
    const paused = pauseTaskTimer(started, t0 + 25_000);

    expect(paused).toMatchObject({
      isRunning: false,
      startedAt: null,
      executedSeconds: 25,
      executedMinutes: 0,
    });
  });

  it("sincroniza tarefa em execução sem alterar isRunning nem startedAt", () => {
    const now = 1_700_000_000_000;
    const virtualStartedAt = now - 125_000; // 2m05s
    const runningTask = createTask({
      isRunning: true,
      startedAt: virtualStartedAt,
      executedSeconds: 0,
      executedMinutes: 0,
    });

    const synced = syncTaskTimer(runningTask, now);

    expect(synced).toMatchObject({
      isRunning: true,
      startedAt: virtualStartedAt,
      executedSeconds: 125,
      executedMinutes: 2,
    });
  });

  it("alterna entre iniciar e pausar via toggleTaskTimer acumulando 5 min + 10 min = 15 min", () => {
    const t0 = 1_700_000_000_000;
    let task = createTask({
      isRunning: false,
      executedSeconds: 0,
      executedMinutes: 0,
    });

    // Play em t0
    task = toggleTaskTimer(task, t0);
    expect(task.isRunning).toBe(true);

    // Pause após 5 min (300s)
    task = toggleTaskTimer(task, t0 + 5 * 60 * 1000);
    expect(task).toMatchObject({
      isRunning: false,
      startedAt: null,
      executedSeconds: 300,
      executedMinutes: 5,
    });

    // Play após mais 5 min parado (t0 + 10 min) e Pause após mais 10 min (t0 + 20 min)
    task = toggleTaskTimer(task, t0 + 10 * 60 * 1000);
    task = toggleTaskTimer(task, t0 + 20 * 60 * 1000);

    expect(task).toMatchObject({
      isRunning: false,
      startedAt: null,
      executedSeconds: 900,
      executedMinutes: 15,
    });
  });

  it("converte estimatedMinutes para segundos sanitizando valores negativos", () => {
    expect(getEstimatedSeconds(createTask({ estimatedMinutes: 10 }))).toBe(600);
    expect(getEstimatedSeconds(createTask({ estimatedMinutes: -5 }))).toBe(0);
  });

  it("dispara alarme apenas quando rodando, com estimativa > 0, ainda não disparado e >= meta", () => {
    const now = 1_700_000_000_000;

    // Parada não dispara.
    expect(
      shouldTriggerTaskAlarm(
        createTask({
          isRunning: false,
          estimatedMinutes: 1,
          executedSeconds: 60,
          alarmTriggered: false,
        }),
        now,
      ),
    ).toBe(false);

    // Sem estimativa não dispara.
    expect(
      shouldTriggerTaskAlarm(
        createTask({
          isRunning: true,
          startedAt: now - 120_000,
          estimatedMinutes: 0,
          alarmTriggered: false,
        }),
        now,
      ),
    ).toBe(false);

    // Já disparado não repete.
    expect(
      shouldTriggerTaskAlarm(
        createTask({
          isRunning: true,
          startedAt: now - 120_000,
          estimatedMinutes: 1,
          alarmTriggered: true,
        }),
        now,
      ),
    ).toBe(false);

    // Rodando e atingindo 60s dispara.
    expect(
      shouldTriggerTaskAlarm(
        createTask({
          isRunning: true,
          startedAt: now - 60_000,
          estimatedMinutes: 1,
          alarmTriggered: false,
        }),
        now,
      ),
    ).toBe(true);
  });

  it("preserva alarmTriggered ao sincronizar, pausar e retomar", () => {
    const t0 = 1_700_000_000_000;
    const alarmTask = createTask({
      isRunning: true,
      startedAt: t0,
      estimatedMinutes: 1,
      alarmTriggered: true,
    });

    const synced = syncTaskTimer(alarmTask, t0 + 70_000);
    expect(synced.alarmTriggered).toBe(true);

    const paused = pauseTaskTimer(synced, t0 + 70_000);
    expect(paused.alarmTriggered).toBe(true);

    const restarted = startTaskTimer(paused, t0 + 80_000);
    expect(restarted.alarmTriggered).toBe(true);
  });
});
