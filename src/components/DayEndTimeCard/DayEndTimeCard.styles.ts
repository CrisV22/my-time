// src/components/DayEndTimeCard/DayEndTimeCard.styles.ts
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    padding: 14,
    justifyContent: "space-between",
    boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.05)",
    elevation: 3,
  },
  endTimeHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  moonIcon: {
    marginRight: 6,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  endTimeBody: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  timeValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: COLORS.textDark,
  },
  editButton: {
    padding: 4,
  },
});
