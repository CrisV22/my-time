// src/components/EndTimePickerModal/EndTimePickerModal.tsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { TimerPicker } from "react-native-timer-picker";

import { COLORS } from "@/constants/colors";
import { sanitizeNonNegativeInt } from "@/utils/numberUtils";
import { styles } from "./EndTimePickerModal.styles";

interface EndTimePickerModalProps {
  visible: boolean;
  currentEndTime: string;
  onClose: () => void;
  onSave: (newTime: string) => void;
}

const HOURS_COUNT = 24;
const MINUTES_COUNT = 60;

const parseTimeString = (timeStr: string) => {
  if (!timeStr || typeof timeStr !== "string") {
    return { hours: 22, minutes: 0 };
  }
  const [rawH, rawM] = timeStr.split(":");
  const h = sanitizeNonNegativeInt(rawH);
  const m = sanitizeNonNegativeInt(rawM);
  return {
    hours: h < HOURS_COUNT ? h : 22,
    minutes: m < MINUTES_COUNT ? m : 0,
  };
};

const formatTwoDigits = (value: number) => String(value).padStart(2, "0");

export const EndTimePickerModal: React.FC<EndTimePickerModalProps> = ({
  visible,
  currentEndTime,
  onClose,
  onSave,
}) => {
  const initialTime = useMemo(
    () => parseTimeString(currentEndTime),
    [currentEndTime],
  );

  const [hours, setHours] = useState(() => initialTime.hours);
  const [minutes, setMinutes] = useState(() => initialTime.minutes);

  useEffect(() => {
    if (visible) {
      const parsed = parseTimeString(currentEndTime);
      setHours(parsed.hours);
      setMinutes(parsed.minutes);
    }
  }, [visible, currentEndTime]);

  const handleDurationChange = useCallback(
    (duration: { hours: number; minutes: number; seconds: number }) => {
      setHours(duration.hours);
      setMinutes(duration.minutes);
    },
    [],
  );

  const handleSave = useCallback(() => {
    const formattedH = formatTwoDigits(hours);
    const formattedM = formatTwoDigits(minutes);
    onSave(`${formattedH}:${formattedM}`);
    onClose();
  }, [hours, minutes, onSave, onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.modalContent}>
          <Text style={styles.title}>Horário de Encerramento</Text>
          <Text style={styles.subtitle}>
            Role para escolher horas e minutos.
          </Text>

          <View style={styles.pickerContainer}>
            {visible ? (
              <TimerPicker
                key="end-time-picker-active"
                hideSeconds
                minuteInterval={1}
                initialValue={initialTime}
                onDurationChange={handleDurationChange}
                padWithNItems={1}
                hourLabel="h"
                minuteLabel="min"
                styles={{
                  backgroundColor: COLORS.white,
                  pickerItem: {
                    fontSize: 22,
                    fontWeight: "bold",
                    color: COLORS.textDark,
                  },
                  pickerLabel: {
                    fontSize: 13,
                    color: COLORS.textMuted,
                  },
                  pickerContainer: {
                    alignItems: "center",
                    justifyContent: "center",
                  },
                }}
              />
            ) : null}
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Fechar</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Salvar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
};
