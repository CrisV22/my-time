// src/components/CreateTaskModal/CreateTaskModal.tsx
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
import { styles } from "./CreateTaskModal.styles";

interface CreateTaskModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (title: string, estimatedMinutes: number, notes?: string) => void;
}

const PRESET_MINUTES = [15, 30, 45, 60];

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  visible,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState("");
  const [minutes, setMinutes] = useState(30);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (visible) {
      setTitle("");
      setMinutes(30);
      setNotes("");
    }
  }, [visible]);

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
                <Text style={styles.modalTitle}>Nova tarefa</Text>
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
                <Text style={styles.saveText}>Adicionar tarefa</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
