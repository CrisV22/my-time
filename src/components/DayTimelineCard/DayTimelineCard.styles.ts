// src/components/DayTimelineCard/DayTimelineCard.styles.ts
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.textDark || "#1A1A1A",
    marginBottom: 12,
  },
  progressBarBackground: {
    height: 12,
    width: "100%",
    backgroundColor: "#EBEBEB",
    borderRadius: 6,
    flexDirection: "row",
    overflow: "hidden",
    marginBottom: 12,
  },
  segmentExecuted: {
    height: "100%",
    backgroundColor: "#52A478", // Verde
  },
  segmentPlanned: {
    height: "100%",
    backgroundColor: "#4A80AA", // Azul
  },
  segmentOverdue: {
    height: "100%",
    backgroundColor: "#D9534F", // Vermelho
  },
  timeLabelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  labelSubtext: {
    fontSize: 11,
    color: COLORS.textMuted || "#8E8E93",
    marginBottom: 2,
  },
  timeText: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textDark || "#1C1C1E",
  },
  timeTextExceeded: {
    color: "#D9534F", // Cor vermelha do texto de término estourado
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: COLORS.textMuted || "#666666",
  },
});
