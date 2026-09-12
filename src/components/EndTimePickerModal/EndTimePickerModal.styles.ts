// src/components/EndTimePickerModal/EndTimePickerModal.styles.ts
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    boxShadow: "0px 8px 24px rgba(0, 0, 0, 0.15)",
    elevation: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textDark,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 20,
  },
  pickerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  column: {
    alignItems: "center",
  },
  arrowButton: {
    padding: 6,
  },
  timeBox: {
    backgroundColor: "#F1F5F9",
    borderRadius: 14,
    width: 64,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 4,
  },
  timeText: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.textDark,
  },
  colon: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.textMuted,
    marginHorizontal: 12,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
  },
  cancelButtonText: {
    color: COLORS.textMuted,
    fontWeight: "600",
    fontSize: 14,
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.blue,
    alignItems: "center",
  },
  saveButtonText: {
    color: COLORS.white,
    fontWeight: "600",
    fontSize: 14,
  },
});
