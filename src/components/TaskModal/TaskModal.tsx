// src/components/TaskModal/TaskModal.tsx
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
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

export const TaskModal: React.FC<TaskModalProps> = ({
  visible,
  onClose,
  onSave,
  initialTitle = "",
  initialMinutes = 30,
  initialNotes = "",
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [minutes, setMinutes] = useState(initialMinutes);
  const [notes, setNotes] = useState(initialNotes);

  useEffect(() => {
    if (visible) {
      setTitle(initialTitle);
      setMinutes(initialMinutes || 30);
      setNotes(initialNotes || "");
    }
  }, [visible, initialTitle, initialMinutes, initialNotes]);

  // Funções de incremento / decremento (+ / - 5 min)
  const handleDecrement = () => {
    setMinutes((prev) => Math.max(5, prev - 5));
  };

  const handleIncrement = () => {
    setMinutes((prev) => prev + 5);
  };

  const handleSave = () => {
    if (!title.trim() || minutes <= 0) return;
    onSave(title.trim(), minutes, notes.trim());
    onClose();
  };

  const isEditing = Boolean(initialTitle);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.bottomSheet}>
              {/* Tracinho visual superior */}
              <View style={styles.handleBar} />

              {/* Cabeçalho */}
              <View style={styles.header}>
                <Text style={styles.modalTitle}>
                  {isEditing ? "Editar tarefa" : "Nova tarefa"}
                </Text>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={18} color={COLORS.textDark} />
                </TouchableOpacity>
              </View>

              {/* 1. Nome */}
              <Text style={styles.label}>Nome</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Ex: Estudar para a prova"
                placeholderTextColor={COLORS.labelMuted}
              />

              {/* 2. Tempo estimado com botões - e + */}
              <Text style={styles.label}>Tempo estimado</Text>
              <View style={styles.stepperContainer}>
                <TouchableOpacity
                  style={styles.stepButton}
                  onPress={handleDecrement}
                >
                  <Ionicons name="remove" size={20} color={COLORS.blue} />
                </TouchableOpacity>

                <View style={styles.timeDisplay}>
                  <TextInput
                    style={styles.timeInputText}
                    value={String(minutes)}
                    onChangeText={(val) => setMinutes(Number(val) || 0)}
                    keyboardType="numeric"
                  />
                  <Text style={styles.minLabel}>min</Text>
                </View>

                <TouchableOpacity
                  style={styles.stepButton}
                  onPress={handleIncrement}
                >
                  <Ionicons name="add" size={20} color={COLORS.blue} />
                </TouchableOpacity>
              </View>

              {/* Atalhos Rápidos (15, 30, 45, 60) */}
              <View style={styles.presetRow}>
                {PRESET_MINUTES.map((m) => {
                  const isSelected = minutes === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() => setMinutes(m)}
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

              {/* 3. Notas (opcional) */}
              <Text style={styles.label}>Notas (opcional)</Text>
              <TextInput
                style={styles.input}
                value={notes}
                onChangeText={setNotes}
                placeholder="Detalhes ou lembretes"
                placeholderTextColor={COLORS.labelMuted}
              />

              {/* Botão Principal */}
              <TouchableOpacity
                style={[
                  styles.saveButton,
                  !title.trim() && styles.saveButtonDisabled,
                ]}
                onPress={handleSave}
                activeOpacity={0.8}
                disabled={!title.trim()}
              >
                <Text style={styles.saveText}>
                  {isEditing ? "Salvar alterações" : "Adicionar tarefa"}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
