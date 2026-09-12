// src/components/EndTimePickerModal/EndTimePickerModal.tsx
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Modal, Text, TouchableOpacity, View } from "react-native";

import { COLORS } from "@/constants/colors";
import { styles } from "./EndTimePickerModal.styles";

interface EndTimePickerModalProps {
  visible: boolean;
  currentEndTime: string;
  onClose: () => void;
  onSave: (newTime: string) => void;
}

// Função auxiliar para extrair horas e minutos com fallback seguro
const parseTimeString = (timeStr: string) => {
  if (!timeStr) return { hours: 22, minutes: 0 };
  const [h, m] = timeStr.split(":").map(Number);
  return {
    hours: !Number.isNaN(h) ? h : 22,
    minutes: !Number.isNaN(m) ? m : 0,
  };
};

export const EndTimePickerModal: React.FC<EndTimePickerModalProps> = ({
  visible,
  currentEndTime,
  onClose,
  onSave,
}) => {
  // Inicialização dinâmica baseada na prop recebida
  const [hours, setHours] = useState(
    () => parseTimeString(currentEndTime).hours,
  );
  const [minutes, setMinutes] = useState(
    () => parseTimeString(currentEndTime).minutes,
  );

  // Re-sincroniza sempre que o modal abre ou a prop muda
  useEffect(() => {
    if (visible) {
      const parsed = parseTimeString(currentEndTime);
      setHours(parsed.hours);
      setMinutes(parsed.minutes);
    }
  }, [visible, currentEndTime]);

  const changeHours = (delta: number) => {
    setHours((prev) => (prev + delta + 24) % 24);
  };

  const changeMinutes = (delta: number) => {
    setMinutes((prev) => (prev + delta + 60) % 60);
  };

  const handleSave = () => {
    const formattedH = String(hours).padStart(2, "0");
    const formattedM = String(minutes).padStart(2, "0");
    onSave(`${formattedH}:${formattedM}`);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalContent}
          onPress={(e) => e.stopPropagation()}
        >
          <Text style={styles.title}>Horário de Encerramento</Text>
          <Text style={styles.subtitle}>
            Defina até que horas pretende trabalhar/estudar hoje.
          </Text>

          {/* Seletor de Horas e Minutos */}
          <View style={styles.pickerContainer}>
            {/* Coluna Horas */}
            <View style={styles.column}>
              <TouchableOpacity
                onPress={() => changeHours(1)}
                style={styles.arrowButton}
              >
                <Ionicons name="chevron-up" size={22} color={COLORS.blue} />
              </TouchableOpacity>

              <View style={styles.timeBox}>
                <Text style={styles.timeText}>
                  {String(hours).padStart(2, "0")}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => changeHours(-1)}
                style={styles.arrowButton}
              >
                <Ionicons name="chevron-down" size={22} color={COLORS.blue} />
              </TouchableOpacity>
            </View>

            <Text style={styles.colon}>:</Text>

            {/* Coluna Minutos */}
            <View style={styles.column}>
              <TouchableOpacity
                onPress={() => changeMinutes(15)}
                style={styles.arrowButton}
              >
                <Ionicons name="chevron-up" size={22} color={COLORS.blue} />
              </TouchableOpacity>

              <View style={styles.timeBox}>
                <Text style={styles.timeText}>
                  {String(minutes).padStart(2, "0")}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => changeMinutes(-15)}
                style={styles.arrowButton}
              >
                <Ionicons name="chevron-down" size={22} color={COLORS.blue} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Botões de Ação */}
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Fechar</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Salvar</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};
