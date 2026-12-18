// src/components/TaskModal/TaskModal.tsx
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Modal, Text, TextInput, TouchableOpacity, View } from "react-native";
import { styles } from "./TaskModal.styles";

interface TaskModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (title: string, estimatedMinutes: number, notes?: string) => void;
}

const PRESETS = [
  { label: "00:10", minutes: 10 },
  { label: "00:15", minutes: 15 },
  { label: "00:30", minutes: 30 },
];

export const TaskModal: React.FC<TaskModalProps> = ({
  visible,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");

  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(30);

  useEffect(() => {
    if (visible) {
      setTitle("");
      setNotes("");
      setHours(0);
      setMinutes(30);
    }
  }, [visible]);

  const totalMinutes = hours * 60 + minutes;

  const changeHour = (delta: number) =>
    setHours((prev) => Math.min(99, Math.max(0, prev + delta)));
  const changeMinute = (delta: number) =>
    setMinutes((prev) => (prev + delta + 60) % 60);

  const applyPreset = (mins: number) => {
    setHours(Math.floor(mins / 60));
    setMinutes(mins % 60);
  };

  const handleSave = () => {
    if (!title.trim() || totalMinutes <= 0) return;
    onSave(title.trim(), totalMinutes, notes.trim() || undefined);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Nova tarefa</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={20} color="#1E293B" />
            </TouchableOpacity>
          </View>

          {/* Nome */}
          <Text style={styles.label}>Nome</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Estudar para a prova"
            placeholderTextColor="#94A3B8"
            value={title}
            onChangeText={setTitle}
          />

          {/* Tempo estimado (apenas Horas : Minutos) */}
          <Text style={styles.label}>Tempo estimado</Text>

          <View style={styles.columnsHeader}>
            <Text style={styles.columnLabel}>Horas</Text>
            <Text style={styles.columnLabel}>Minutos</Text>
          </View>

          <View style={styles.pickerRow}>
            <TimeColumn
              value={hours}
              onUp={() => changeHour(1)}
              onDown={() => changeHour(-1)}
            />
            <Text style={styles.colon}>:</Text>
            <TimeColumn
              value={minutes}
              onUp={() => changeMinute(1)}
              onDown={() => changeMinute(-1)}
            />
          </View>

          {/* Presets */}
          <View style={styles.presetsRow}>
            {PRESETS.map((p) => {
              const active = totalMinutes === p.minutes;
              return (
                <TouchableOpacity
                  key={p.minutes}
                  onPress={() => applyPreset(p.minutes)}
                  style={[
                    styles.presetChip,
                    active && styles.presetChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      active && styles.presetChipTextActive,
                    ]}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Notas */}
          <Text style={styles.label}>Notas (opcional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Detalhes ou lembretes"
            placeholderTextColor="#94A3B8"
            value={notes}
            onChangeText={setNotes}
          />

          {/* Botão Salvar */}
          <TouchableOpacity
            style={[
              styles.saveButton,
              (!title.trim() || totalMinutes <= 0) && styles.saveButtonDisabled,
            ]}
            disabled={!title.trim() || totalMinutes <= 0}
            onPress={handleSave}
          >
            <Text style={styles.saveButtonText}>Adicionar tarefa</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const TimeColumn = ({
  value,
  onUp,
  onDown,
}: {
  value: number;
  onUp: () => void;
  onDown: () => void;
}) => (
  <View style={styles.timeColumn}>
    <TouchableOpacity onPress={onUp} style={styles.arrowButton}>
      <Ionicons name="chevron-up" size={22} color="#4A7C9B" />
    </TouchableOpacity>

    <View style={styles.timeValueBox}>
      <Text style={styles.timeValueText}>
        {String(value).padStart(2, "0")}
      </Text>
    </View>

    <TouchableOpacity onPress={onDown} style={styles.arrowButton}>
      <Ionicons name="chevron-down" size={22} color="#4A7C9B" />
    </TouchableOpacity>
  </View>
);