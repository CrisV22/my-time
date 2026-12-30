// src/components/EndTimePickerModal/EndTimePickerModal.tsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native";

import {
  TimeWheelPicker,
  TimeWheelValue,
} from "@/components/TimeWheelPicker/TimeWheelPicker";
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

const parseTimeString = (timeStr: string): TimeWheelValue => {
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

  const [wheelValue, setWheelValue] = useState<TimeWheelValue>(initialTime);
  const [openCycle, setOpenCycle] = useState(0);

  useEffect(() => {
    if (visible) {
      setWheelValue(parseTimeString(currentEndTime));
      setOpenCycle((prev) => prev + 1);
    }
  }, [visible, currentEndTime]);

  const handleSave = useCallback(() => {
    const formattedH = formatTwoDigits(
      sanitizeNonNegativeInt(wheelValue.hours),
    );
    const formattedM = formatTwoDigits(
      sanitizeNonNegativeInt(wheelValue.minutes),
    );
    onSave(`${formattedH}:${formattedM}`);
    onClose();
  }, [wheelValue, onSave, onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.modalContent}>
          <Text style={styles.title}>Horário de Encerramento</Text>
          <Text style={styles.subtitle}>
            Role para escolher horas e minutos.
          </Text>

          <View style={styles.pickerContainer}>
            {visible ? (
              <TimeWheelPicker
                pickerKey={`end-time-picker-${openCycle}`}
                value={initialTime}
                onChange={setWheelValue}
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
      </View>
    </Modal>
  );
};
