// src/components/TaskEmptyState/TaskEmptyState.tsx
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";
import { styles } from "./TaskEmptyState.styles";

export const TaskEmptyState: React.FC = () => {
  return (
    <View style={styles.emptyContainer}>
      <Ionicons name="checkmark-done" size={40} color={COLORS.iconMuted} />
      <Text style={styles.emptyTitle}>Nenhuma tarefa ainda</Text>
      <Text style={styles.emptySubtitle}>
        Adicione tarefas com tempo estimado para montar sua linha do tempo.
      </Text>
    </View>
  );
};
