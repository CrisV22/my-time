// src/components/Header/Header.styles.ts
import { COLORS } from "@/constants/colors";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    // Sintaxe moderna unificada de sombra para React Native / Web
    boxShadow: "0px 1px 4px rgba(0, 0, 0, 0.08)",
    elevation: 2, // Suporte para Android
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.textDark,
    lineHeight: 24,
  },
});
