// // src/hooks/__tests__/useDayController.test.tsx

// // Funções do Testing Library para renderizar o hook e testar comportamentos assíncronos.
// import { act, renderHook, waitFor } from "@testing-library/react-native";

// // Tipos de domínio da tarefa.
// import { TASK_STATUS, Task } from "@/domain/task";

// // Hook coordenador sob teste.
// import { useDayController } from "@/hooks/useDayController";

// // Módulos que serão mockados para isolar o `useDayController` do SQLite e do motor do cronômetro.
// import { useTaskTimer } from "@/hooks/useTaskTimer";
// import type { AlarmService } from "@/services/alarmService";
// import * as taskService from "@/services/taskService";

// // Factory compartilhada de tarefas de domínio para os testes.
// import { createTask } from "@/test-utils/taskFactory";

// jest.mock("@/services/taskService");
// jest.mock("@/hooks/useTaskTimer");

// const mockedTaskService = jest.mocked(taskService);
// const mockedUseTaskTimer = jest.mocked(useTaskTimer);

// describe("useDayController (coordenação da tela do dia)", () => {
//   // Guarda os callbacks passados ao `useTaskTimer` em cada renderização.
//   let latestTimerCallbacks: {
//     onTaskStart?: (task: Task) => void | Promise<void>;
//     onTaskPause?: (task: Task) => void | Promise<void>;
//     onTaskAlarm?: (task: Task) => void | Promise<void>;
//   } = {};

//   const toggleTimerMock = jest.fn((_taskId: string) => {});
//   const startTimerMock = jest.fn((_taskId: string) => {});
//   const pauseTimerMock = jest.fn((_taskId: string) => {});

//   const alarmServiceMock: AlarmService = {
//     triggerTaskAlarm: jest.fn(async () => {}),
//     stopAlarm: jest.fn(async () => {}),
//   };

//   function configureMocks() {
//     latestTimerCallbacks = {};

//     mockedUseTaskTimer.mockImplementation((options) => {
//       latestTimerCallbacks = {
//         onTaskStart: options.onTaskStart,
//         onTaskPause: options.onTaskPause,
//         onTaskAlarm: options.onTaskAlarm,
//       };

//       return {
//         hasRunningTask: false,
//         startTimer: startTimerMock,
//         pauseTimer: pauseTimerMock,
//         toggleTimer: toggleTimerMock,
//       };
//     });

//     mockedTaskService.loadDaySession.mockResolvedValue({
//       tasks: [],
//       manualEndTime: "22:00",
//       firstTaskTime: null,
//     });
//   }

//   beforeEach(() => {
//     jest.resetAllMocks();
//     configureMocks();
//   });

//   it("carrega a sessão inicial do dia, atualiza estado e calcula métricas da linha do tempo", async () => {
//     const initialTasks = [
//       createTask({
//         id: "t-1",
//         estimatedMinutes: 60,
//         executedMinutes: 30,
//         executedSeconds: 1800,
//       }),
//     ];

//     mockedTaskService.loadDaySession.mockResolvedValueOnce({
//       tasks: initialTasks,
//       manualEndTime: "21:00",
//       firstTaskTime: "08:00",
//     });

//     const { result } = await renderHook(() =>
//       useDayController("2026-12-12", alarmServiceMock),
//     );

//     await waitFor(() => {
//       expect(result.current.isLoading).toBe(false);
//     });

//     expect(mockedTaskService.loadDaySession).toHaveBeenCalledWith("2026-12-12");
//     expect(result.current.tasks).toEqual(initialTasks);
//     expect(result.current.manualEndTime).toBe("21:00");
//     expect(result.current.startTime).toBe("08:00");
//     expect(result.current.calculatedEndTime).toBe("09:00");
//     expect(result.current.totalEstimatedMinutes).toBe(60);
//     expect(result.current.totalExecutedMinutes).toBe(30);
//     expect(result.current.executedPercentage).toBe(50);
//     expect(result.current.remainingPercentage).toBe(50);
//   });

//   it("adiciona tarefa via createDayTask, atualiza startTime e fecha o modal", async () => {
//     const createdTask = createTask({
//       id: "t-created",
//       title: "Revisar PR",
//       estimatedMinutes: 25,
//     });

//     mockedTaskService.createDayTask.mockResolvedValueOnce({
//       task: createdTask,
//       firstTaskTime: "09:00",
//     });

//     const { result } = await renderHook(() =>
//       useDayController("2026-12-12", alarmServiceMock),
//     );

//     await waitFor(() => {
//       expect(result.current.isLoading).toBe(false);
//     });

//     act(() => {
//       result.current.handleOpenTaskModal();
//     });
//     expect(result.current.isTaskModalOpen).toBe(true);

//     await act(async () => {
//       await result.current.handleAddTask("Revisar PR", 25, "Notas");
//     });

//     expect(mockedTaskService.createDayTask).toHaveBeenCalledWith({
//       date: "2026-12-12",
//       existingTasksCount: 0,
//       title: "Revisar PR",
//       estimatedMinutes: 25,
//       notes: "Notas",
//     });
//     expect(result.current.startTime).toBe("09:00");
//     expect(result.current.tasks).toEqual([createdTask]);
//     expect(result.current.isTaskModalOpen).toBe(false);
//   });

//   it("edita tarefa selecionada via updateDayTask e limpa editingTask ao fechar", async () => {
//     const originalTask = createTask({
//       id: "t-1",
//       title: "Antiga",
//       estimatedMinutes: 30,
//     });
//     const updatedTask = createTask({
//       id: "t-1",
//       title: "Atualizada",
//       estimatedMinutes: 45,
//       notes: "Nova nota",
//     });

//     mockedTaskService.loadDaySession.mockResolvedValueOnce({
//       tasks: [originalTask],
//       manualEndTime: "22:00",
//       firstTaskTime: "08:00",
//     });
//     mockedTaskService.updateDayTask.mockResolvedValueOnce(updatedTask);

//     const { result } = await renderHook(() =>
//       useDayController("2026-12-12", alarmServiceMock),
//     );

//     await waitFor(() => {
//       expect(result.current.isLoading).toBe(false);
//     });

//     act(() => {
//       result.current.handleOpenEditTaskModal("t-1");
//     });
//     expect(result.current.isTaskModalOpen).toBe(true);
//     expect(result.current.editingTask).toEqual(originalTask);

//     await act(async () => {
//       await result.current.handleUpdateTask("Atualizada", 45, "Nova nota");
//     });

//     expect(mockedTaskService.updateDayTask).toHaveBeenCalledWith(
//       "2026-12-12",
//       originalTask,
//       {
//         title: "Atualizada",
//         estimatedMinutes: 45,
//         notes: "Nova nota",
//       },
//     );
//     expect(result.current.tasks).toEqual([updatedTask]);
//     expect(result.current.isTaskModalOpen).toBe(false);
//     expect(result.current.editingTask).toBeNull();
//   });

//   it("remove tarefa via deleteDayTask e limpa startTime quando a última tarefa é excluída", async () => {
//     const task = createTask({ id: "t-only" });

//     mockedTaskService.loadDaySession.mockResolvedValueOnce({
//       tasks: [task],
//       manualEndTime: "22:00",
//       firstTaskTime: "08:00",
//     });
//     mockedTaskService.deleteDayTask.mockResolvedValueOnce({
//       shouldClearFirstTaskTime: true,
//     });

//     const { result } = await renderHook(() =>
//       useDayController("2026-12-12", alarmServiceMock),
//     );

//     await waitFor(() => {
//       expect(result.current.isLoading).toBe(false);
//     });

//     await act(async () => {
//       await result.current.handleDeleteTask("t-only");
//     });

//     expect(mockedTaskService.deleteDayTask).toHaveBeenCalledWith(
//       "2026-12-12",
//       "t-only",
//       0,
//     );
//     expect(result.current.tasks).toEqual([]);
//     expect(result.current.startTime).toBe("--:--");
//   });

//   it("registra tempo manual via addManualTaskExecutionTime e fecha o modal de execução", async () => {
//     const task = createTask({
//       id: "t-1",
//       executedMinutes: 10,
//       executedSeconds: 600,
//     });
//     const updatedTask = createTask({
//       id: "t-1",
//       executedMinutes: 25,
//       executedSeconds: 1500,
//     });

//     mockedTaskService.loadDaySession.mockResolvedValueOnce({
//       tasks: [task],
//       manualEndTime: "22:00",
//       firstTaskTime: "08:00",
//     });
//     mockedTaskService.addManualTaskExecutionTime.mockResolvedValueOnce(
//       updatedTask,
//     );

//     const { result } = await renderHook(() =>
//       useDayController("2026-12-12", alarmServiceMock),
//     );

//     await waitFor(() => {
//       expect(result.current.isLoading).toBe(false);
//     });

//     act(() => {
//       result.current.handleOpenExecutionModal("t-1");
//     });
//     expect(result.current.isExecutionModalVisible).toBe(true);
//     expect(result.current.selectedTaskForLog).toEqual(task);

//     await act(async () => {
//       await result.current.handleSaveExecutionTime(15);
//     });

//     expect(mockedTaskService.addManualTaskExecutionTime).toHaveBeenCalledWith(
//       "2026-12-12",
//       task,
//       15,
//     );
//     expect(result.current.tasks).toEqual([updatedTask]);
//     expect(result.current.isExecutionModalVisible).toBe(false);
//     expect(result.current.selectedTaskForLog).toBeNull();
//   });

//   it("salva manualEndTime via saveDayManualEndTime e fecha o picker modal", async () => {
//     mockedTaskService.saveDayManualEndTime.mockResolvedValueOnce(undefined);

//     const { result } = await renderHook(() =>
//       useDayController("2026-12-12", alarmServiceMock),
//     );

//     await waitFor(() => {
//       expect(result.current.isLoading).toBe(false);
//     });

//     act(() => {
//       result.current.handleEditEndTime();
//     });
//     expect(result.current.isEndTimePickerModalVisible).toBe(true);

//     await act(async () => {
//       await result.current.handleSaveEndTime("20:30");
//     });

//     expect(mockedTaskService.saveDayManualEndTime).toHaveBeenCalledWith(
//       "20:30",
//     );
//     expect(result.current.manualEndTime).toBe("20:30");
//     expect(result.current.isEndTimePickerModalVisible).toBe(false);
//   });

//   it("delega toggleTimer no handleTogglePlay e persiste nos callbacks onTaskStart e onTaskPause", async () => {
//     mockedTaskService.persistDayTask.mockResolvedValue(undefined);

//     const { result } = await renderHook(() =>
//       useDayController("2026-12-12", alarmServiceMock),
//     );

//     await waitFor(() => {
//       expect(result.current.isLoading).toBe(false);
//     });

//     act(() => {
//       result.current.handleTogglePlay("t-1");
//     });
//     expect(toggleTimerMock).toHaveBeenCalledWith("t-1");

//     const startedTask = createTask({ id: "t-1", isRunning: true });
//     const pausedTask = createTask({
//       id: "t-1",
//       isRunning: false,
//       executedSeconds: 45,
//     });

//     await act(async () => {
//       await latestTimerCallbacks.onTaskStart?.(startedTask);
//       await latestTimerCallbacks.onTaskPause?.(pausedTask);
//     });

//     expect(mockedTaskService.persistDayTask).toHaveBeenCalledTimes(2);
//     expect(mockedTaskService.persistDayTask).toHaveBeenNthCalledWith(
//       1,
//       "2026-12-12",
//       startedTask,
//       TASK_STATUS.IN_PROGRESS,
//     );
//     expect(mockedTaskService.persistDayTask).toHaveBeenNthCalledWith(
//       2,
//       "2026-12-12",
//       pausedTask,
//       TASK_STATUS.IN_PROGRESS,
//     );
//   });

//   it("dispara, persiste e permite dispensar activeAlarmTask, limpando-o ao excluir a tarefa", async () => {
//     const alarmedTask = createTask({
//       id: "t-alarm",
//       isRunning: true,
//       alarmTriggered: true,
//     });

//     mockedTaskService.loadDaySession.mockResolvedValueOnce({
//       tasks: [alarmedTask],
//       manualEndTime: "22:00",
//       firstTaskTime: "08:00",
//     });
//     mockedTaskService.persistDayTask.mockResolvedValue(undefined);
//     mockedTaskService.deleteDayTask.mockResolvedValueOnce({
//       shouldClearFirstTaskTime: true,
//     });

//     const { result } = await renderHook(() =>
//       useDayController("2026-12-12", alarmServiceMock),
//     );

//     await waitFor(() => {
//       expect(result.current.isLoading).toBe(false);
//     });

//     await act(async () => {
//       await latestTimerCallbacks.onTaskAlarm?.(alarmedTask);
//     });

//     expect(result.current.activeAlarmTask).toEqual(alarmedTask);
//     expect(alarmServiceMock.triggerTaskAlarm).toHaveBeenCalledWith(alarmedTask);
//     expect(mockedTaskService.persistDayTask).toHaveBeenCalledWith(
//       "2026-12-12",
//       alarmedTask,
//       TASK_STATUS.IN_PROGRESS,
//     );

//     await act(async () => {
//       await result.current.handleDismissAlarm();
//     });

//     expect(result.current.activeAlarmTask).toBeNull();
//     expect(alarmServiceMock.stopAlarm).toHaveBeenCalledTimes(1);

//     await act(async () => {
//       await latestTimerCallbacks.onTaskAlarm?.(alarmedTask);
//     });
//     expect(result.current.activeAlarmTask).toEqual(alarmedTask);

//     await act(async () => {
//       await result.current.handleDeleteTask("t-alarm");
//     });

//     expect(result.current.activeAlarmTask).toBeNull();
//     expect(alarmServiceMock.stopAlarm).toHaveBeenCalledTimes(2);
//   });
// });
