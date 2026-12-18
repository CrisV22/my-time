// src/components/TaskCard/TaskCard.tsx
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

import { COLORS } from "@/constants/colors";
import { styles } from "./TaskCard.styles";

// src/components/TaskCard/TaskCard.tsx (apenas a interface/type e props relevantes)
export interface Task {
  id: string;
  title: string;
  estimatedMinutes: number;
  executedMinutes: number;
  executedSeconds: number;
  durationSeconds: number;
  remainingSeconds: number;
  notes?: string;
  isRunning: boolean;
  startedAt?: number | null;
}

interface TaskCardProps {
  task: Task;
  onTogglePlay?: (id: string) => void;
  onAddTime?: (id: string) => void;
  onEdit?: (id: string) => void;
  onTransfer?: (id: string) => void;
  onDelete?: (id: string) => void;
}

const formatMinutesToHHMM = (totalMinutes: number): string => {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onTogglePlay,
  onAddTime,
  onEdit,
  onTransfer,
  onDelete,
}) => {
  const { id, title, executedMinutes, estimatedMinutes, isRunning } = task;

  // Cálculos de tempo e progresso
  // 1. Converter estimativa e tempo executado para segundos
  const estimatedSeconds = task.estimatedMinutes * 60;
  const currentExecutedSeconds =
    task.executedSeconds ?? task.executedMinutes * 60;

  // 2. Identificar se houve estouro de tempo
  const isOverdue = currentExecutedSeconds > estimatedSeconds;

  // 3. Calcular o tempo excedido
  const overdueSeconds = isOverdue
    ? currentExecutedSeconds - estimatedSeconds
    : 0;
  const overdueMinutes = Math.floor(overdueSeconds / 60);

  // 4. Cálculo das larguras proporcionais para a barra
  let greenBarPercentage = 0;
  let redBarPercentage = 0;

  if (!isOverdue) {
    // Enquanto estiver dentro do prazo estimado:
    greenBarPercentage = (currentExecutedSeconds / estimatedSeconds) * 100;
    redBarPercentage = 0;
  } else {
    // Quando ultrapassar o estimado:
    // A barra verde preenche a proporção equivalente ao tempo estimado sobre o total executado
    greenBarPercentage = (estimatedSeconds / currentExecutedSeconds) * 100;
    // A barra vermelha preenche o restante
    redBarPercentage = (overdueSeconds / currentExecutedSeconds) * 100;
  }

  return (
    <View style={styles.card}>
      {/* Topo do Card */}
      <View style={styles.headerRow}>
        {/* Botão de Play / Pause */}
        <TouchableOpacity
          style={[
            styles.playButton,
            { backgroundColor: isRunning ? COLORS.executed : COLORS.planned },
          ]}
          onPress={() => onTogglePlay?.(id)}
          activeOpacity={0.8}
        >
          <Ionicons
            name={isRunning ? "pause" : "play"}
            size={22}
            color={COLORS.white}
          />
        </TouchableOpacity>

        {/* Título e Tempos */}
        <View style={styles.titleContainer}>
          <Text style={styles.taskTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.timeText}>
            {formatMinutesToHHMM(executedMinutes)} /{" "}
            {formatMinutesToHHMM(estimatedMinutes)}
          </Text>
        </View>

        {/* Mini Barra de Progresso + Excesso */}
        <View style={styles.container}>
          {/* Container da Barra de Progresso */}
          <View style={styles.progressBarTrack}>
            {/* Parte Verde (Executado dentro do prazo) */}
            <View
              style={[
                styles.progressBarGreen,
                { width: `${greenBarPercentage}%` },
                // Arredonda a borda direita apenas se não houver estouro
                !isOverdue && styles.roundedRight,
              ]}
            />

            {/* Parte Vermelha (Tempo excedido) */}
            {isOverdue && (
              <View
                style={[
                  styles.progressBarRed,
                  { width: `${redBarPercentage}%` },
                ]}
              />
            )}
          </View>

          {/* Indicador de minutos excedidos */}
          {isOverdue && (
            <Text style={styles.overdueText}>
              +{overdueMinutes > 0 ? overdueMinutes : 1}min
            </Text>
          )}
        </View>
      </View>

      {/* Ações da Tarefa */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => onAddTime?.(id)}
        >
          <Ionicons name="add" size={18} color={COLORS.executed} />
          <Text style={styles.actionText}>Tempo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => onEdit?.(id)}
        >
          <Ionicons name="pencil" size={16} color={COLORS.edit} />
          <Text style={styles.actionText}>Editar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => onTransfer?.(id)}
        >
          <Ionicons name="swap-horizontal" size={16} color={COLORS.transfer} />
          <Text style={styles.actionText}>Transferir</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => onDelete?.(id)}
        >
          <Ionicons name="trash-outline" size={16} color={COLORS.overdue} />
          <Text style={styles.actionText}>Excluir</Text>
        </TouchableOpacity>

        <View style={styles.dragHandle}>
          <MaterialCommunityIcons
            name="drag-vertical"
            size={20}
            color={COLORS.labelMuted}
          />
        </View>
      </View>
    </View>
  );
};
