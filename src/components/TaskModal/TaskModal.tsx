// src/components/TaskModal/TaskModal.tsx
import {
  TimeWheelPicker,
  TimeWheelValue,
} from "@/components/TimeWheelPicker/TimeWheelPicker";
import { COLORS } from "@/constants/colors";
import { sanitizeNonNegativeInt } from "@/utils/numberUtils";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { styles } from "./TaskModal.styles";

interface TaskModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (title: string, estimatedMinutes: number, notes?: string) => void;
  initialTitle?: string;
  initialMinutes?: number;
  initialNotes?: string;
}

const PRESET_MINUTES = [15, 30, 45, 60];
const DEFAULT_MINUTES = 30;

const minutesToWheelValue = (totalMinutes: number): TimeWheelValue => {
  const safeMinutes = sanitizeNonNegativeInt(totalMinutes);
  return {
    hours: Math.floor(safeMinutes / 60),
    minutes: safeMinutes % 60,
  };
};

export const TaskModal: React.FC<TaskModalProps> = ({
  visible,
  onClose,
  onSave,
  initialTitle = "",
  initialMinutes = DEFAULT_MINUTES,
  initialNotes = "",
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [minutes, setMinutes] = useState<number>(
    sanitizeNonNegativeInt(initialMinutes) || DEFAULT_MINUTES,
  );
  const [notes, setNotes] = useState(initialNotes);
  const [openCycle, setOpenCycle] = useState(0);

  useEffect(() => {
    if (visible) {
      const safeInitial = sanitizeNonNegativeInt(initialMinutes);
      setTitle(initialTitle);
      setMinutes(safeInitial > 0 ? safeInitial : DEFAULT_MINUTES);
      setNotes(initialNotes || "");
      setOpenCycle((prev) => prev + 1);
    }
  }, [visible, initialTitle, initialMinutes, initialNotes]);

  const handleWheelChange = useCallback((next: TimeWheelValue) => {
    const total =
      sanitizeNonNegativeInt(next.hours) * 60 +
      sanitizeNonNegativeInt(next.minutes);
    setMinutes(total);
  }, []);

  const handleSelectPreset = useCallback((preset: number) => {
    setMinutes(sanitizeNonNegativeInt(preset));
  }, []);

  const handleSave = useCallback(() => {
    const trimmedTitle = title.trim();
    const safeMinutes = sanitizeNonNegativeInt(minutes);
    if (!trimmedTitle || safeMinutes <= 0) return;

    onSave(trimmedTitle, safeMinutes, notes.trim());
    onClose();
  }, [title, minutes, notes, onSave, onClose]);

  const isEditing = Boolean(initialTitle);
  const wheelValue = minutesToWheelValue(minutes);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.bottomSheet}>
          <View style={styles.handleBar} />

          <View style={styles.header}>
            <Text style={styles.modalTitle}>
              {isEditing ? "Editar tarefa" : "Nova tarefa"}
            </Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={18} color={COLORS.textDark} />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Nome</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Ex: Estudar para a prova"
            placeholderTextColor={COLORS.labelMuted}
          />

          <Text style={styles.label}>Tempo estimado</Text>
          <View style={styles.pickerWrapper}>
            {visible ? (
              <TimeWheelPicker
                pickerKey={`task-time-picker-${openCycle}`}
                value={wheelValue}
                onChange={handleWheelChange}
              />
            ) : null}
          </View>

          <View style={styles.presetRow}>
            {PRESET_MINUTES.map((m) => {
              const isSelected = minutes === m;
              return (
                <TouchableOpacity
                  key={m}
                  style={[styles.chip, isSelected && styles.chipActive]}
                  onPress={() => handleSelectPreset(m)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextActive,
                    ]}
                  >
                    {m}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Notas (opcional)</Text>
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            placeholder="Detalhes ou lembretes"
            placeholderTextColor={COLORS.labelMuted}
          />

          <TouchableOpacity
            style={[
              styles.saveButton,
              (!title.trim() || sanitizeNonNegativeInt(minutes) <= 0) &&
                styles.saveButtonDisabled,
            ]}
            onPress={handleSave}
            activeOpacity={0.8}
            disabled={!title.trim() || sanitizeNonNegativeInt(minutes) <= 0}
          >
            <Text style={styles.saveText}>
              {isEditing ? "Salvar alterações" : "Adicionar tarefa"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
