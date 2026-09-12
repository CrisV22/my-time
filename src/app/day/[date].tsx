// src/app/day/[date].tsx
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Componentes
import { CreateTaskModal } from "@/components/CreateTaskModal/CreateTaskModal";
import { DayEndTimeCard } from "@/components/DayEndTimeCard/DayEndTimeCard";
import { DayTimelineCard } from "@/components/DayTimelineCard/DayTimelineCard";
import { EndTimePickerModal } from "@/components/EndTimePickerModal/EndTimePickerModal";
import { Header } from "@/components/Header/Header";
import { TaskCard } from "@/components/TaskCard/TaskCard";
import { TimePrecisionCard } from "@/components/TimePrecisionCard/TimePrecisionCard";

// Utilitários e Constantes
import { TaskEmptyState } from "@/components/TaskEmptyState/TaskEmptyState";
import { COLORS } from "@/constants/colors";
import { useDayTasks } from "@/hooks/useDayTasks";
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
    calculatedEndTime,
    isEndTimePickerModalVisible,
    isCreateTaskModalOpen,
    handleEditEndTime,
    handleSaveEndTime,
    handleCloseEndTimeModal,
    handleOpenCreateTaskModal,
    handleCloseCreateTaskModal,
    handleAddTask,
    handleTogglePlay,
    handleDeleteTask,
  } = useDayTasks();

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
          endTime={calculatedEndTime}
          progress={{
            executedPercentage: tasks.length > 0 ? 55 : 0,
            overduePercentage: tasks.length > 0 ? 2 : 0,
            plannedPercentage: tasks.length > 0 ? 18 : 0,
            openPercentage: tasks.length > 0 ? 25 : 100,
          }}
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
              onDelete={handleDeleteTask}
            />
          ))
        )}
      </ScrollView>

      {/* Botão Flutuante para Adicionar Tarefa (+ FAB) */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleOpenCreateTaskModal}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      <CreateTaskModal
        visible={isCreateTaskModalOpen}
        onClose={handleCloseCreateTaskModal}
        onSave={handleAddTask}
      />
    </SafeAreaView>
  );
}
