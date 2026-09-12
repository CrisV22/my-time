// src/app/day/[date].tsx
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Componentes
import { CreateTaskModal } from "@/components/CreateTaskModal/CreateTaskModal";
import { DayEndTimeCard } from "@/components/DayEndTimeCard/DayEndTimeCard";
import { DayTimelineCard } from "@/components/DayTimelineCard/DayTimelineCard";
import { EndTimePickerModal } from "@/components/EndTimePickerModal/EndTimePickerModal";
import { Header } from "@/components/Header/Header";
import { Task, TaskCard } from "@/components/TaskCard/TaskCard";
import { TimePrecisionCard } from "@/components/TimePrecisionCard/TimePrecisionCard";

// Utilitários e Constantes
import { COLORS } from "@/constants/colors";
import { formatDateTitle } from "@/utils/dateUtils";
import { calculateEndTime } from "@/utils/timeUtils";
import { styles } from "../../styles/[date].styles";

export default function DayScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();

  // Converte a string 'YYYY-MM-DD' recebida via rota para 'Sexta-feira, 11 de Setembro'
  const formattedTitle = formatDateTitle(date || "");

  // Estados do Horário de Encerramento (Configuração Manual do Dia)
  const [manualEndTime, setManualEndTime] = useState("--:--");
  const [isEndTimePickerModalVisible, setisEndTimePickerModalVisible] =
    useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);

  // Estado das Tarefas do Dia
  const [tasks, setTasks] = useState<Task[]>([]);
  const [firstTaskTime, setFirstTaskTime] = useState<string | null>(null);

  // Handlers do Modal de Encerramento
  const handleEditEndTime = () => setisEndTimePickerModalVisible(true);
  const handleSaveEndTime = (newTime: string) => setManualEndTime(newTime);

  // Handlers do Modal de Criação de Tarefas
  const handleAddTask = (
    title: string,
    estimatedMinutes: number,
    notes?: string,
  ) => {
    // Se for a primeira tarefa do dia, define a hora de início com base no horário atual
    if (tasks.length === 0 && !firstTaskTime) {
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      setFirstTaskTime(currentHHMM);
    }

    const newTask: Task = {
      id: Date.now().toString(),
      title,
      executedMinutes: 0, // Começa em zero
      estimatedMinutes,
      isRunning: false,
    };

    setTasks((prev) => [...prev, newTask]);
  };

  // Handlers Ações Tarefas (Tempo/Editar/Transferir/Deletar/Arrastar)
  const handleTogglePlay = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, isRunning: !task.isRunning } : task,
      ),
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  // Lógica Dinâmica de Horários
  const startTime = firstTaskTime ?? "--:--";

  const totalEstimatedMinutes = useMemo(() => {
    return tasks.reduce((acc, task) => acc + task.estimatedMinutes, 0);
  }, [tasks]);

  const calculatedEndTime = useMemo(() => {
    if (tasks.length === 0) return manualEndTime;
    return calculateEndTime(startTime, totalEstimatedMinutes);
  }, [startTime, totalEstimatedMinutes, tasks.length, manualEndTime]);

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
          onClose={() => setisEndTimePickerModalVisible(false)}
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
          // Estado Vazio (Empty State)
          <View style={styles.emptyContainer}>
            <Ionicons
              name="checkmark-done"
              size={40}
              color={COLORS.iconMuted}
            />
            <Text style={styles.emptyTitle}>Nenhuma tarefa ainda</Text>
            <Text style={styles.emptySubtitle}>
              Adicione tarefas com tempo estimado para montar sua linha do
              tempo.
            </Text>
          </View>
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
        onPress={() => setIsCreateTaskModalOpen(true)}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      <CreateTaskModal
        visible={isCreateTaskModalOpen}
        onClose={() => setIsCreateTaskModalOpen(false)}
        onSave={handleAddTask}
      />
    </SafeAreaView>
  );
}
