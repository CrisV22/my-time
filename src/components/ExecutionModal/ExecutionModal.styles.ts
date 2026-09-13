import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  container: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#FFF",
    borderRadius: 20,
    padding: 20,
    elevation: 5,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textDark || "#1A1A1A",
  },
  closeButton: {
    padding: 4,
  },
  taskTitle: {
    fontSize: 14,
    color: COLORS.textMuted || "#666",
    marginBottom: 16,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#F2F4F8",
    justifyContent: "center",
    alignItems: "center",
  },
  inputContainer: {
    flex: 1,
    height: 44,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 8,
    paddingHorizontal: 12,
  },
  input: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.textDark || "#1A1A1A",
    textAlign: "right",
    paddingRight: 4,
  },
  unitText: {
    fontSize: 12,
    color: COLORS.textMuted || "#888",
    alignSelf: "center",
  },
  presetsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  presetChip: {
    flex: 1,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F8F9FA",
    borderWidth: 1,
    borderColor: "#EAEAEA",
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 3,
  },
  presetChipActive: {
    borderColor: COLORS.blue || "#007AFF",
    backgroundColor: "#EBF3FF",
  },
  presetChipText: {
    fontSize: 13,
    color: COLORS.textDark || "#333",
  },
  presetChipTextActive: {
    color: COLORS.blue || "#007AFF",
    fontWeight: "bold",
  },
  saveButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#F0F6FF",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  saveButtonText: {
    color: COLORS.blue || "#007AFF",
    fontWeight: "600",
    fontSize: 15,
  },
  modeToggleRow: {
    flexDirection: "row",
    backgroundColor: "#F2F4F8",
    borderRadius: 10,
    padding: 3,
    marginBottom: 16,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 6,
    alignItems: "center",
    borderRadius: 8,
  },
  modeButtonActive: {
    backgroundColor: "#FFF",
  },
  modeButtonSubtractActive: {
    backgroundColor: "#FFF",
  },
  modeText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMuted || "#666",
  },
  modeTextActive: {
    color: COLORS.blue || "#007AFF",
  },
  modeTextSubtractActive: {
    color: COLORS.overdue || "#D9534F",
  },
  signText: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.blue || "#007AFF",
    marginRight: 2,
  },
  negativeSign: {
    color: COLORS.overdue || "#D9534F",
  },
  limitText: {
    fontSize: 11,
    color: COLORS.overdue || "#D9534F",
    textAlign: "center",
    marginBottom: 12,
  },
  presetChipSubtractActive: {
    borderColor: COLORS.overdue || "#D9534F",
    backgroundColor: "#FDF2F2",
  },
  presetChipTextSubtractActive: {
    color: COLORS.overdue || "#D9534F",
    fontWeight: "bold",
  },
  saveButtonSubtract: {
    backgroundColor: "#FDF2F2",
  },
  saveButtonTextSubtract: {
    color: COLORS.overdue || "#D9534F",
  },
});
