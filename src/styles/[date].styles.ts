// src/styles/[date].styles.ts
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 80, // Aumentado para o FAB não cobrir o final da lista
  },
  metricsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },

  // Título da Seção
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textDark,
    marginTop: 20,
    marginBottom: 12,
  },

  // Botão Flutuante (FAB)
  fab: {
    position: "absolute",
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.blue,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    boxShadow: "0px 4px 10px rgba(0, 0, 0, 0.15)",
  },
  // Fundo escurecido que cobre a tela para destacar o alerta da tarefa.
  alarmBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  // Cartão central do modal de alarme.
  alarmCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    gap: 12,
  },
  // Título principal do alerta.
  alarmTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  // Nome da tarefa que disparou o alarme.
  alarmSubtitle: {
    fontSize: 15,
  },
  // Botão para parar som/vibração e fechar o modal.
  alarmButton: {
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: COLORS.edit ?? "#111827",
  },
  // Texto do botão de silenciar.
  alarmButtonText: {
    color: COLORS.white,
    fontWeight: "600",
  },
});
