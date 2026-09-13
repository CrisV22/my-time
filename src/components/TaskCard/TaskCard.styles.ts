import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    alignItems: "flex-end",
  },
  progressBarTrack: {
    width: 100, // Largura total fixa da barra
    height: 10,
    backgroundColor: "#E0E0E0", // Cor de fundo do trilho
    borderRadius: 5,
    flexDirection: "row",
    overflow: "hidden", // Mantém as bordas arredondadas nos cantos
  },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    boxShadow: "0px 2px 8px rgba(0, 0, 0, 0.04)",
    elevation: 2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.blue,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  pauseButton: {
    backgroundColor: COLORS.transfer,
  },
  titleContainer: {
    flex: 1,
    marginRight: 8,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textDark,
    marginBottom: 2,
  },
  timeText: {
    fontSize: 12,
    color: COLORS.labelMuted,
  },
  progressContainer: {
    alignItems: "flex-end",
  },
  miniBarBackground: {
    width: 60,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.iconMuted || "#E0E0E0",
    flexDirection: "row",
    overflow: "hidden",
  },
  progressBarGreen: {
    height: "100%",
    backgroundColor: COLORS.executed,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
  },
  progressBarRed: {
    height: "100%",
    backgroundColor: COLORS.overdue,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  roundedRight: {
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  overdueText: {
    fontSize: 10,
    fontWeight: "bold",
    color: COLORS.overdue,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
  },
  actionItem: {
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  dragHandle: {
    justifyContent: "center",
    alignItems: "center",
    paddingLeft: 4,
  },
});
