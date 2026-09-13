// src/components/DayTimelineCard/DayTimelineCard.tsx
import { Text, View } from "react-native";
import { styles } from "./DayTimelineCard.styles";

interface DayTimelineCardProps {
  readonly startTime: string;
  readonly endTime: string;
  readonly calculatedEndTime?: string;
  readonly totalEstimatedMinutes: number;
  readonly totalExecutedMinutes: number;
  readonly totalOverdueMinutes: number;
}

// Converte "HH:mm" para minutos no dia
const parseTimeToMinutes = (timeStr?: string): number => {
  if (!timeStr?.includes(":")) return 0;
  const parts = timeStr.split(":");
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 0;
  return hours * 60 + minutes;
};

export function DayTimelineCard({
  startTime,
  endTime,
  calculatedEndTime,
  totalEstimatedMinutes = 0,
  totalExecutedMinutes = 0,
  totalOverdueMinutes = 0,
}: DayTimelineCardProps) {
  const validStartTime =
    startTime?.includes(":") && !startTime.includes("-") ? startTime : "00:00";
  const validEndTime =
    endTime?.includes(":") && !endTime.includes("-") ? endTime : "23:59";
  const displayCalculatedEnd = calculatedEndTime || endTime;

  const startInMinutes = parseTimeToMinutes(validStartTime);
  const endInMinutes = parseTimeToMinutes(validEndTime);
  const calculatedEndInMinutes = parseTimeToMinutes(displayCalculatedEnd);

  // Identifica se ultrapassa o horário limite ou se vira o dia
  const isOvernightOrExceeded =
    calculatedEndInMinutes < startInMinutes ||
    calculatedEndInMinutes > endInMinutes;

  // Janela disponível em minutos
  let totalAvailableMinutes = endInMinutes - startInMinutes;
  if (totalAvailableMinutes <= 0) {
    totalAvailableMinutes = 24 * 60 + totalAvailableMinutes;
  }

  // Define a escala da barra
  const totalRequiredMinutes = Math.max(
    totalEstimatedMinutes,
    totalExecutedMinutes,
  );
  const maxBarMinutes = Math.max(
    isOvernightOrExceeded ? totalRequiredMinutes : totalAvailableMinutes,
    1,
  );

  // Minutos por segmento
  const executedWithinEstimate = Math.min(
    totalExecutedMinutes,
    totalEstimatedMinutes,
  );
  const plannedRemaining = Math.max(
    0,
    totalEstimatedMinutes - totalExecutedMinutes,
  );
  const overdueMinutes = totalOverdueMinutes;

  // Porcentagens
  const executedPercent = Math.max(
    0,
    (executedWithinEstimate / maxBarMinutes) * 100,
  );
  const plannedPercent = Math.max(0, (plannedRemaining / maxBarMinutes) * 100);
  const overduePercent = Math.max(0, (overdueMinutes / maxBarMinutes) * 100);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Linha do tempo do dia</Text>

      {/* Track da Barra Multi-segmento */}
      <View style={styles.progressBarBackground}>
        {/* Executado (Verde) */}
        {executedPercent > 0 && (
          <View
            style={[
              styles.segmentExecuted,
              { width: `${Math.min(executedPercent, 100)}%` },
            ]}
          />
        )}

        {/* Planejado / Restante (Azul) */}
        {plannedPercent > 0 && (
          <View
            style={[
              styles.segmentPlanned,
              { width: `${Math.min(plannedPercent, 100 - executedPercent)}%` },
            ]}
          />
        )}

        {/* Ultrapassado / Overdue (Vermelho) */}
        {overduePercent > 0 && (
          <View
            style={[
              styles.segmentOverdue,
              { width: `${Math.min(overduePercent, 100)}%` },
            ]}
          />
        )}
      </View>

      {/* Horários abaixo da barra */}
      <View style={styles.timeLabelsRow}>
        <View>
          <Text style={styles.labelSubtext}>Início</Text>
          <Text style={styles.timeText}>{startTime || "--:--"}</Text>
        </View>

        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.labelSubtext}>Previsão de término</Text>
          <Text
            style={[
              styles.timeText,
              isOvernightOrExceeded && styles.timeTextExceeded,
            ]}
          >
            {displayCalculatedEnd || "--:--"}
          </Text>
        </View>
      </View>

      {/* Legenda de Cores */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#EBEBEB" }]} />
          <Text style={styles.legendText}>Em aberto</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#4A80AA" }]} />
          <Text style={styles.legendText}>Planejado</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#52A478" }]} />
          <Text style={styles.legendText}>Executado</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: "#D9534F" }]} />
          <Text style={styles.legendText}>Ultrapassado</Text>
        </View>
      </View>
    </View>
  );
}
