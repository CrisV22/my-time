// src/components/TaskModal/TaskModal.styles.ts
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  container: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1E293B",
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0F172A",
    backgroundColor: "#F8FAFC",
    marginBottom: 12,
  },

  // Seletor H:M:S
  columnsHeader: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 4,
  },
  columnLabel: {
    fontSize: 12,
    color: "#64748B",
    width: 80,
    textAlign: "center",
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 8,
  },
  timeColumn: {
    alignItems: "center",
    width: 80,
  },
  arrowButton: {
    padding: 6,
  },
  timeValueBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minWidth: 64,
    alignItems: "center",
  },
  timeValueText: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1E293B",
  },
  colon: {
    fontSize: 26,
    fontWeight: "700",
    color: "#1E293B",
    marginHorizontal: 4,
    marginBottom: 4,
  },

  // Chips de preset
  presetsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 14,
    gap: 8,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
  },
  presetChipActive: {
    backgroundColor: "#4A7C9B",
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  presetChipTextActive: {
    color: "#FFFFFF",
  },

  // Botão salvar
  saveButton: {
    backgroundColor: "#5B8FB9",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});