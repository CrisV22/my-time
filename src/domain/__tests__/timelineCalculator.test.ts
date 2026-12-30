// src/domain/__tests__/timelineCalculator.test.ts

// Funções do Jest para estruturar suítes, casos de teste e asserções.
import { describe, expect, it } from "@jest/globals";

// Funções puras de cálculo da linha do tempo do dia.
import {
  calculateDayEndTime,
  calculateDayTimelineMetrics,
  resolveDayStartTime,
} from "@/domain/timelineCalculator";

// Factory compartilhada de tarefas para os testes.
import { createTask } from "@/test-utils/taskFactory";

describe("timelineCalculator (regras puras da linha do tempo)", () => {
  describe("resolveDayStartTime", () => {
    it("retorna '--:--' quando não há tarefas no dia", () => {
      // Mesmo que exista um `firstTaskTime` residual, sem tarefas o início do dia deve ser '--:--'.
      expect(resolveDayStartTime(0, "08:30")).toBe("--:--");
    });

    it("retorna '--:--' quando há tarefas mas firstTaskTime é null", () => {
      expect(resolveDayStartTime(2, null)).toBe("--:--");
    });

    it("retorna firstTaskTime quando há tarefas e horário inicial definido", () => {
      expect(resolveDayStartTime(2, "09:15")).toBe("09:15");
    });
  });

  describe("calculateDayEndTime", () => {
    it("retorna '--:--' quando startTime é '--:--' ou não há tarefas", () => {
      expect(calculateDayEndTime("--:--", 60, 2)).toBe("--:--");
      expect(calculateDayEndTime("08:00", 60, 0)).toBe("--:--");
    });

    it("soma totalEstimatedMinutes ao startTime para calcular a previsão de término", () => {
      // 08:00 + 90 minutos = 09:30.
      expect(calculateDayEndTime("08:00", 90, 2)).toBe("09:30");
    });
  });

  describe("calculateDayTimelineMetrics", () => {
    it("retorna métricas zeradas quando a lista de tarefas está vazia", () => {
      const metrics = calculateDayTimelineMetrics([]);

      expect(metrics).toEqual({
        totalEstimatedMinutes: 0,
        totalExecutedMinutes: 0,
        totalOverdueMinutes: 0,
        timelineBaseMinutes: 0,
        executedPercentage: 0,
        overduePercentage: 0,
        remainingMinutes: 0,
        remainingPercentage: 0,
      });
    });

    it("calcula totais, restante e percentagens quando o executado está dentro do estimado", () => {
      // Tarefa 1: 60 min estimados, 30 min executados.
      // Tarefa 2: 40 min estimados, 20 min executados.
      // Totais: 100 min estimados, 50 min executados, 50 min restantes, 0 min de excesso.
      const tasks = [
        createTask({
          id: "t-1",
          estimatedMinutes: 60,
          executedMinutes: 30,
          executedSeconds: 1800,
        }),
        createTask({
          id: "t-2",
          estimatedMinutes: 40,
          executedMinutes: 20,
          executedSeconds: 1200,
        }),
      ];

      const metrics = calculateDayTimelineMetrics(tasks);

      expect(metrics).toEqual({
        totalEstimatedMinutes: 100,
        totalExecutedMinutes: 50,
        totalOverdueMinutes: 0,
        timelineBaseMinutes: 100,
        executedPercentage: 50,
        overduePercentage: 0,
        remainingMinutes: 50,
        remainingPercentage: 50,
      });
    });

    it("calcula overdue e usa totalExecutedMinutes como base quando o executado supera o estimado", () => {
      // Tarefa 1: 30 min estimados, 45 min executados (+15 min de excesso).
      // Tarefa 2: 20 min estimados, 25 min executados (+5 min de excesso).
      // Estimado total = 50 min; Executado total = 70 min -> base = 70 min; overdue = 20 min.
      const tasks = [
        createTask({
          id: "t-1",
          estimatedMinutes: 30,
          executedMinutes: 45,
          executedSeconds: 2700,
        }),
        createTask({
          id: "t-2",
          estimatedMinutes: 20,
          executedMinutes: 25,
          executedSeconds: 1500,
        }),
      ];

      const metrics = calculateDayTimelineMetrics(tasks);

      expect(metrics.totalEstimatedMinutes).toBe(50);
      expect(metrics.totalExecutedMinutes).toBe(70);
      expect(metrics.totalOverdueMinutes).toBe(20);
      expect(metrics.timelineBaseMinutes).toBe(70);
      expect(metrics.remainingMinutes).toBe(0);
      expect(metrics.remainingPercentage).toBe(0);
      expect(metrics.executedPercentage).toBe(100);
      expect(metrics.overduePercentage).toBeCloseTo((20 / 70) * 100, 5);
    });
  });
});
