// src/styles/index.styles.ts
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export const calendarTheme = {
  backgroundColor: COLORS.cardBg,
  calendarBackground: COLORS.cardBg,
  textSectionTitleColor: COLORS.labelMuted,
  monthTextColor: COLORS.textDark,
  textMonthFontWeight: "bold" as const,
  textMonthFontSize: 16,
  textDayFontSize: 14,
  textDayHeaderFontSize: 12,
  todayTextColor: COLORS.blue,
  dayTextColor: COLORS.textDark,
  textDisabledColor: "#D3D3D3",
};

export const getMarkedDatesConfig = (selectedDate: string) => ({
  [selectedDate]: {
    selected: true,
    selectedColor: COLORS.blue,
    selectedTextColor: COLORS.white,
  },
});

export const ICON_CONFIG = {
  planButton: {
    size: 18,
    color: COLORS.white,
  },
  calendarArrow: {
    size: 18,
    color: COLORS.blue,
  },
};

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA", // Mudar levemente o fundo da tela para o card branco sobressair
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: COLORS.textDark,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 20,
  },
  todayCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
    // Sombra para destacar o card
    boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.05)",
    elevation: 3,
  },
  todayLeftContent: {
    flex: 1,
  },
  todayLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: COLORS.blue,
    textTransform: "uppercase",
  },
  todayDateText: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.textDark,
    marginTop: 2,
  },
  planButton: {
    backgroundColor: COLORS.blue,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    // Sombra suave no botão de ação
    boxShadow: "0px 2px 6px rgba(0, 0, 0, 0.15)",
    elevation: 2,
  },
  planIcon: {
    marginRight: 6,
  },
  planButtonText: {
    color: COLORS.white,
    fontWeight: "600",
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textDark,
    marginBottom: 12,
  },
  calendarCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    padding: 8,
    // Sombra para o Card do Calendário
    boxShadow: "0px 4px 16px rgba(0, 0, 0, 0.06)",
    elevation: 4,
  },
  arrowContainer: {
    padding: 4,
  },
  footerText: {
    textAlign: "center",
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 16,
  },
});
