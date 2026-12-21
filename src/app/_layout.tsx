// src/app/_layout.tsx
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { ActivityIndicator, View, useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { configureCalendarLocale } from "@/config/calendarLocale";
import { getDatabase } from "@/database/db";
import { configureNotificationHandler } from "@/services/alarmSchedulerService";

// Executa a tradução do calendário globalmente na inicialização
configureCalendarLocale();

// Regista o comportamento de notificações locais antes da montagem das rotas.
configureNotificationHandler();

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [isDbReady, setIsDbReady] = useState(false);

  useEffect(() => {
    async function prepareDatabase() {
      try {
        // Inicializa o banco de dados SQLite e cria as tabelas
        await getDatabase();
        setIsDbReady(true);
      } catch (error) {
        console.error("Erro ao inicializar o banco de dados:", error);
      } finally {
        // Libera o SplashScreen nativo após o banco inicializar
        await SplashScreen.hideAsync();
      }
    }

    prepareDatabase();
  }, []);

  // Exibe um carregando leve caso o banco ainda esteja criando as tabelas
  if (!isDbReady) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />

      {/* O Stack habilita a pilha de navegação nativa do Expo Router */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="day/[date]" />
      </Stack>
    </ThemeProvider>
  );
}
