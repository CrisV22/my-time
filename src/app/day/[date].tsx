// src/app/day/[date].tsx
// Tela principal do dia: coordena a leitura da data pela rota, conecta o
// controlador (`useDayController`), monta o serviço de alarme (vibração + áudio)
// e exibe os cards e modais da agenda diária.

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo } from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Componentes de interface da tela do dia.
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal/ConfirmDeleteModal";
import { DayEndTimeCard } from "@/components/DayEndTimeCard/DayEndTimeCard";
import { DayTimelineCard } from "@/components/DayTimelineCard/DayTimelineCard";
import { EndTimePickerModal } from "@/components/EndTimePickerModal/EndTimePickerModal";
import { ExecutionModal } from "@/components/ExecutionModal/ExecutionModal";
import { Header } from "@/components/Header/Header";
import { TaskCard } from "@/components/TaskCard/TaskCard";
import { TaskEmptyState } from "@/components/TaskEmptyState/TaskEmptyState";
import { TaskModal } from "@/components/TaskModal/TaskModal";
import { TimePrecisionCard } from "@/components/TimePrecisionCard/TimePrecisionCard";

// Constantes, hooks, serviços e estilos.
import { COLORS } from "@/constants/colors";
import { useAlarmAudio } from "@/hooks/useAlarmAudio";
import { useDayController } from "@/hooks/useDayController";
import { createAlarmService } from "@/services/alarmService";
import { formatDateTitle } from "@/utils/dateUtils";
import { styles } from "../../styles/[date].styles";

export default function DayScreen() {
  // Lê o parâmetro `date` da URL (formato esperado: `YYYY-MM-DD`).
  const { date } = useLocalSearchParams<{ date: string }>();

  // Formata a data para exibição amigável no cabeçalho da tela.
  const formattedTitle = formatDateTitle(date || "");

  // Hook de áudio isolado para tocar/parar o som do alarme sem acoplar a tela.
  const { playSound, stopSound } = useAlarmAudio();

  // Instancia o serviço de alarme apenas quando `playSound` ou `stopSound` mudarem,
  // combinando o padrão de vibração do serviço com o áudio da tela.
  const alarmService = useMemo(
    () =>
      createAlarmService({
        onPlaySound: playSound,
        onStopSound: stopSound,
      }),
    [playSound, stopSound],
  );

  // Controlador principal do dia: concentra estado, persistência e callbacks de alarme.
  const {
    tasks,
    startTime,
    manualEndTime,
    // endTime,
    calculatedEndTime,
    isEndTimePickerModalVisible,
    isTaskModalOpen,
    editingTask,
    isExecutionModalVisible,
    selectedTaskForLog,
    taskToDelete,
    activeAlarmTask,
    totalEstimatedMinutes,
    totalExecutedMinutes,
    totalOverdueMinutes,
    handleEditEndTime,
    handleSaveEndTime,
    handleCloseEndTimeModal,
    handleOpenTaskModal,
    handleOpenEditTaskModal,
    handleCloseTaskModal,
    handleAddTask,
    handleUpdateTask,
    handleTogglePlay,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleConfirmDeleteTask,
    handleOpenExecutionModal,
    handleCloseExecutionModal,
    handleSaveExecutionTime,
    handleDismissAlarm,
  } = useDayController(date, alarmService);

  // Ao desmontar a tela, garante que vibração e som sejam encerrados.
  useEffect(() => {
    return () => {
      void alarmService.stopAlarm();
    };
  }, [alarmService]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho com a data formatada */}
        <Header title={formattedTitle} />

        {/* Linha de métricas rápidas (precisão e horário final desejado) */}
        <View style={styles.metricsRow}>
          <TimePrecisionCard />
          <DayEndTimeCard
            endTime={manualEndTime}
            onEditEndTime={handleEditEndTime}
          />
        </View>

        {/* Modal para escolher o horário final manual do dia */}
        <EndTimePickerModal
          visible={isEndTimePickerModalVisible}
          currentEndTime={manualEndTime}
          onClose={handleCloseEndTimeModal}
          onSave={handleSaveEndTime}
        />

        {/* Linha do tempo comparando tempo estimado, executado e atraso */}
        <DayTimelineCard
          startTime={startTime}
          endTime={manualEndTime}
          calculatedEndTime={calculatedEndTime}
          totalEstimatedMinutes={totalEstimatedMinutes}
          totalExecutedMinutes={totalExecutedMinutes}
          totalOverdueMinutes={totalOverdueMinutes}
        />

        {/* Seção de tarefas do dia */}
        <Text style={styles.sectionTitle}>Tarefas</Text>

        {tasks.length === 0 ? (
          <TaskEmptyState />
        ) : (
          // Renderiza cada tarefa com ações de timer, edição, exclusão e registro manual.
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onTogglePlay={handleTogglePlay}
              onEdit={handleOpenEditTaskModal}
              onDelete={handleOpenDeleteModal}
              onAddTime={handleOpenExecutionModal}
            />
          ))
        )}
      </ScrollView>

      {/* Botão flutuante (+) para criar uma nova tarefa */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleOpenTaskModal}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      {/* Modal de criação ou edição de tarefa */}
      <TaskModal
        visible={isTaskModalOpen}
        onClose={handleCloseTaskModal}
        onSave={editingTask ? handleUpdateTask : handleAddTask}
        initialTitle={editingTask?.title}
        initialMinutes={editingTask?.estimatedMinutes}
        initialNotes={editingTask?.notes}
      />

      {/* Modal para registrar minutos executados manualmente */}
      <ExecutionModal
        visible={isExecutionModalVisible}
        taskTitle={selectedTaskForLog?.title}
        currentExecutedMinutes={selectedTaskForLog?.executedMinutes}
        onClose={handleCloseExecutionModal}
        onSave={handleSaveExecutionTime}
      />

      {/* Modal de confirmação antes de excluir uma tarefa */}
      <ConfirmDeleteModal
        visible={Boolean(taskToDelete)}
        taskTitle={taskToDelete?.title}
        onCancel={handleCloseDeleteModal}
        onConfirm={handleConfirmDeleteTask}
      />

      {/* Modal de alarme quando uma tarefa ultrapassa o tempo estimado */}
      <Modal
        visible={Boolean(activeAlarmTask)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          void handleDismissAlarm();
        }}
      >
        <View style={styles.alarmBackdrop}>
          <View style={styles.alarmCard}>
            <Text style={styles.alarmTitle}>Tempo estimado atingido</Text>
            <Text style={styles.alarmSubtitle}>
              {activeAlarmTask?.title ?? "Tarefa em andamento"}
            </Text>
            <TouchableOpacity
              style={styles.alarmButton}
              onPress={() => {
                void handleDismissAlarm();
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.alarmButtonText}>Silenciar alarme</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
