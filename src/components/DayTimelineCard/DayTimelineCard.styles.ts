// src/components/DayTimelineCard/DayTimelineCard.styles.ts
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.05)",
    elevation: 3,
  },
  title: {
    fontSize: 14,
    fontWeight: "bold",
    color: COLORS.textDark,
    marginBottom: 12,
  },
  // Contêiner com os cantos arredondados que corta o conteúdo interno
  progressBarBackground: {
    height: 12,
    backgroundColor: COLORS.open,
    borderRadius: 6,
    flexDirection: "row",
    overflow: "hidden", // Mantém os cantos arredondados nas pontas da barra inteira
    marginBottom: 16,
  },
  progressSegment: {
    height: "100%",
    // Sem borderRadius aqui para que a transição entre cores fique contínua
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  timeColumn: {
    flex: 1,
  },
  alignRight: {
    alignItems: "flex-end",
  },
  timeLabel: {
    fontSize: 11,
    color: COLORS.labelMuted,
    marginBottom: 2,
  },
  timeValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textDark,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  legendText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
});
