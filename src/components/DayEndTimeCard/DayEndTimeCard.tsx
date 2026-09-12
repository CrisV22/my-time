// src/components/DayEndTimeCard/DayEndTimeCard.tsx
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

import { COLORS } from "@/constants/colors";
import { styles } from "./DayEndTimeCard.styles";

interface DayEndTimeCardProps {
  endTime: string; // Torne obrigatório se a tela pai sempre controlar o estado
  onEditEndTime: () => void;
}

export const DayEndTimeCard: React.FC<DayEndTimeCardProps> = ({
  endTime,
  onEditEndTime,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.endTimeHeader}>
        <Ionicons
          name="moon"
          size={18}
          color={COLORS.blue}
          style={styles.moonIcon}
        />
        <Text style={styles.cardTitle}>Finalizar o dia às</Text>
      </View>

      <View style={styles.endTimeBody}>
        <Text style={styles.timeValue}>{endTime}</Text>
        <TouchableOpacity
          activeOpacity={0.6}
          onPress={onEditEndTime}
          style={styles.editButton}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityLabel="Editar horário de encerramento do dia"
          accessibilityRole="button"
        >
          <Ionicons name="pencil" size={16} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
};
