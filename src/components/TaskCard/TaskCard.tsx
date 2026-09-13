// src/components/TaskCard/TaskCard.tsx
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

import { COLORS } from "@/constants/colors";
import { styles } from "./TaskCard.styles";

export interface Task {
  id: string;
  title: string;
  executedMinutes: number;
  estimatedMinutes: number;
  isRunning?: boolean;
  notes?: string;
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
  const isOverdue = executedMinutes > estimatedMinutes;
  const overdueMinutes = isOverdue ? executedMinutes - estimatedMinutes : 0;

  // Porcentagem para a mini-barra
  const progressRatio = Math.min(executedMinutes / estimatedMinutes, 1);
  const executedPercent = progressRatio * 100;
  const overduePercent = isOverdue
    ? Math.min(
        ((executedMinutes - estimatedMinutes) / estimatedMinutes) * 100,
        25,
      )
    : 0;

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
        <View style={styles.progressContainer}>
          <View
            style={[styles.miniBarBackground, { backgroundColor: COLORS.open }]}
          >
            <View
              style={[
                styles.miniBarSegment,
                {
                  width: `${executedPercent}%`,
                  backgroundColor: COLORS.executed,
                },
              ]}
            />
            {isOverdue && (
              <View
                style={[
                  styles.miniBarSegment,
                  {
                    width: `${overduePercent}%`,
                    backgroundColor: COLORS.overdue,
                  },
                ]}
              />
            )}
          </View>

          {isOverdue && (
            <Text style={[styles.overdueText, { color: COLORS.overdue }]}>
              +{overdueMinutes}min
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
