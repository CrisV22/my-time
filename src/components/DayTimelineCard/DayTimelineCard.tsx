// src/components/DayTimelineCard/DayTimelineCard.tsx
import React from "react";
import { Text, View } from "react-native";

import { COLORS } from "@/constants/colors";
import { styles } from "./DayTimelineCard.styles";

export interface TimelineProgress {
  executedPercentage: number;
  overduePercentage: number;
  plannedPercentage: number;
  openPercentage: number;
}

interface DayTimelineCardProps {
  startTime?: string;
  endTime: string;
  progress?: TimelineProgress;
}

export const DayTimelineCard: React.FC<DayTimelineCardProps> = ({
  startTime = "08:00",
  endTime,
  progress = {
    executedPercentage: 0,
    overduePercentage: 0,
    plannedPercentage: 0,
    openPercentage: 100,
  },
}) => {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Linha do tempo do dia</Text>

      {/* Barra Multi-Segmentada usando as cores centralizadas */}
      <View style={styles.progressBarBackground}>
        {progress.executedPercentage > 0 && (
          <View
            style={[
              styles.progressSegment,
              {
                width: `${progress.executedPercentage}%`,
                backgroundColor: COLORS.executed,
              },
            ]}
          />
        )}
        {progress.overduePercentage > 0 && (
          <View
            style={[
              styles.progressSegment,
              {
                width: `${progress.overduePercentage}%`,
                backgroundColor: COLORS.overdue,
              },
            ]}
          />
        )}
        {progress.plannedPercentage > 0 && (
          <View
            style={[
              styles.progressSegment,
              {
                width: `${progress.plannedPercentage}%`,
                backgroundColor: COLORS.planned,
              },
            ]}
          />
        )}
        {progress.openPercentage > 0 && (
          <View
            style={[
              styles.progressSegment,
              {
                width: `${progress.openPercentage}%`,
                backgroundColor: COLORS.open,
              },
            ]}
          />
        )}
      </View>

      {/* Horários de Início e Término */}
      <View style={styles.timeRow}>
        <View style={styles.timeColumn}>
          <Text style={styles.timeLabel}>Início</Text>
          <Text style={styles.timeValue}>{startTime}</Text>
        </View>

        <View style={[styles.timeColumn, styles.alignRight]}>
          <Text style={styles.timeLabel}>Previsão de término</Text>
          <Text style={styles.timeValue}>{endTime}</Text>
        </View>
      </View>

      {/* Legenda com as mesmas constantes */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: COLORS.open }]} />
          <Text style={styles.legendText}>Em aberto</Text>
        </View>

        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: COLORS.planned }]} />
          <Text style={styles.legendText}>Planejado</Text>
        </View>

        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: COLORS.executed }]} />
          <Text style={styles.legendText}>Executado</Text>
        </View>

        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: COLORS.overdue }]} />
          <Text style={styles.legendText}>Ultrapassado</Text>
        </View>
      </View>
    </View>
  );
};
