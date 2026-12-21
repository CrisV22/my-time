// src/hooks/useAlarmAudio.ts
// Hook responsável por tocar e parar o som do alarme de forma segura,
// isolando a API nativa de áudio (`expo-audio`) do restante da aplicação.

import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from "expo-audio";
import { useCallback, useEffect, useRef } from "react";

// Arquivo de áudio empacotado no app. Ajuste o caminho se o som estiver em outra pasta.
const ALARM_SOUND_SOURCE = require("@/assets/sounds/alarm.mp3");

export function useAlarmAudio() {
  // Guarda a instância ativa do player para podermos pausar e liberar memória depois.
  const playerRef = useRef<AudioPlayer | null>(null);

  // Para qualquer áudio em execução e remove o player para evitar vazamento de memória
  // ou som preso após o usuário dispensar o alarme.
  const stopSound = useCallback(() => {
    const player = playerRef.current;
    playerRef.current = null;

    if (!player) {
      return;
    }

    try {
      player.pause();
      player.remove();
    } catch {
      // Falhas durante o encerramento não devem quebrar o fluxo de limpeza da tela.
    }
  }, []);

  // src/hooks/useAlarmAudio.ts
  const isStartingRef = useRef(false);

  const playSound = useCallback(async () => {
    // Evita sobrepor ou race condition se o disparo for chamado duas vezes em sequência.
    if (isStartingRef.current) {
      return;
    }

    isStartingRef.current = true;
    await stopSound();

    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
      });

      const player = createAudioPlayer(ALARM_SOUND_SOURCE);
      player.loop = true;
      playerRef.current = player;
      player.play();
    } catch (error) {
      // Se falhar após atribuir o ref, garante que não fique um player pendurado.
      stopSound();

      if (__DEV__) {
        console.error("[useAlarmAudio] Falha ao iniciar áudio:", error);
      }
    } finally {
      isStartingRef.current = false;
    }
  }, [stopSound]);

  // Garante que o som seja desligado automaticamente se o usuário sair da tela.
  useEffect(() => {
    return () => {
      void stopSound();
    };
  }, [stopSound]);

  return { playSound, stopSound };
}
