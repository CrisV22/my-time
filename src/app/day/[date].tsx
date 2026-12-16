// src/app/day/[date].tsx
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Componentes
import { DayEndTimeCard } from "@/components/DayEndTimeCard/DayEndTimeCard";
import { EndTimePickerModal } from "@/components/EndTimePickerModal/EndTimePickerModal";
import { ExecutionModal } from "@/components/ExecutionModal/ExecutionModal";
import { Header } from "@/components/Header/Header";
import { TaskCard } from "@/components/TaskCard/TaskCard";
import { TaskModal } from "@/components/TaskModal/TaskModal";
import { TimePrecisionCard } from "@/components/TimePrecisionCard/TimePrecisionCard";

// Utilitários e Constantes
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal/ConfirmDeleteModal";
import { DayTimelineCard } from "@/components/DayTimelineCard/DayTimelineCard";
import { TaskEmptyState } from "@/components/TaskEmptyState/TaskEmptyState";
import { COLORS } from "@/constants/colors";
import { useDayController } from "@/hooks/useDayController";
import { formatDateTitle } from "@/utils/dateUtils";
import { styles } from "../../styles/[date].styles";

export default function DayScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();

  // Converte a string 'YYYY-MM-DD' recebida via rota para 'Sexta-feira, 11 de Setembro'
  const formattedTitle = formatDateTitle(date || "");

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
  } = useDayController(date);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho da Tela */}
        <Header title={formattedTitle} />

        {/* Linha de Métricas */}
        <View style={styles.metricsRow}>
          <TimePrecisionCard />
          <DayEndTimeCard
            endTime={manualEndTime}
            onEditEndTime={handleEditEndTime}
          />
        </View>

        {/* Modal de Ajuste de Horário */}
        <EndTimePickerModal
          visible={isEndTimePickerModalVisible}
          currentEndTime={manualEndTime}
          onClose={handleCloseEndTimeModal}
          onSave={handleSaveEndTime}
        />

        {/* Linha do Tempo Dinâmica */}
        <DayTimelineCard
          startTime={startTime}
          endTime={manualEndTime}
          calculatedEndTime={calculatedEndTime}
          totalEstimatedMinutes={totalEstimatedMinutes}
          totalExecutedMinutes={totalExecutedMinutes}
          totalOverdueMinutes={totalOverdueMinutes}
        />

        {/* Seção de Lista de Tarefas */}
        <Text style={styles.sectionTitle}>Tarefas</Text>

        {tasks.length === 0 ? (
          <TaskEmptyState />
        ) : (
          // Lista de Tarefas Renderizadas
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

      {/* Botão Flutuante para Adicionar Tarefa (+ FAB) */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleOpenTaskModal}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      {/* Modal de Adição/Edição de Tarefa */}
      <TaskModal
        visible={isTaskModalOpen}
        onClose={handleCloseTaskModal}
        onSave={editingTask ? handleUpdateTask : handleAddTask}
        initialTitle={editingTask?.title}
        initialMinutes={editingTask?.estimatedMinutes}
        initialNotes={editingTask?.notes}
      />

      {/* Modal de Registro de Execução */}
      <ExecutionModal
        visible={isExecutionModalVisible}
        taskTitle={selectedTaskForLog?.title}
        currentExecutedMinutes={selectedTaskForLog?.executedMinutes}
        onClose={handleCloseExecutionModal}
        onSave={handleSaveExecutionTime}
      />

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmDeleteModal
        visible={Boolean(taskToDelete)}
        taskTitle={taskToDelete?.title}
        onCancel={handleCloseDeleteModal}
        onConfirm={handleConfirmDeleteTask}
      />
    </SafeAreaView>
  );
}
