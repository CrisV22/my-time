import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Modal, Text, TextInput, TouchableOpacity, View } from "react-native";
import { styles } from "./ExecutionModal.styles";

interface ExecutionModalProps {
  visible: boolean;
  taskTitle?: string;
  currentExecutedMinutes?: number;
  onClose: () => void;
  onSave: (addedMinutes: number) => void;
}

export const ExecutionModal: React.FC<ExecutionModalProps> = ({
  visible,
  taskTitle,
  currentExecutedMinutes = 0,
  onClose,
  onSave,
}) => {
  const [minutes, setMinutes] = useState(15);

  useEffect(() => {
    if (visible) {
      setMinutes(15);
    }
  }, [visible]);

  // O valor máximo que pode ser subtraído é o total executado da tarefa
  const minAllowed = -currentExecutedMinutes;

  const handleIncrement = () => {
    setMinutes((prev) => prev + 5);
  };

  const handleDecrement = () => {
    setMinutes((prev) => Math.max(minAllowed, prev - 5));
  };

  const handleSave = () => {
    if (minutes === 0) return;
    onSave(minutes);
    onClose();
  };

  const presetValues = [15, 30, 45, 60];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Registrar execução</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons
                name="close"
                size={20}
                color={COLORS.textMuted || "#666"}
              />
            </TouchableOpacity>
          </View>

          {/* Nome da Tarefa */}
          {taskTitle && <Text style={styles.taskTitle}>{taskTitle}</Text>}

          {/* Stepper Input (- / +) */}
          <View style={styles.stepperRow}>
            <TouchableOpacity
              style={styles.stepButton}
              onPress={handleDecrement}
            >
              <Ionicons
                name="remove"
                size={20}
                color={minutes < 0 ? COLORS.overdue : COLORS.blue || "#007AFF"}
              />
            </TouchableOpacity>

            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.input, minutes < 0 && { color: COLORS.overdue }]}
                keyboardType="numeric"
                value={String(minutes)}
                onChangeText={(val) => {
                  // Permite digitar sinal de menos ou números
                  if (val === "" || val === "-") {
                    setMinutes(0);
                    return;
                  }
                  const num = Number.parseInt(val, 10);
                  if (!Number.isNaN(num)) {
                    // Impede o valor de ser menor do que o limite permitido
                    setMinutes(Math.max(minAllowed, num));
                  }
                }}
              />
              <Text style={styles.unitText}>min</Text>
            </View>

            <TouchableOpacity
              style={styles.stepButton}
              onPress={handleIncrement}
            >
              <Ionicons
                name="add"
                size={20}
                color={minutes < 0 ? COLORS.overdue : COLORS.blue || "#007AFF"}
              />
            </TouchableOpacity>
          </View>

          {/* Presets (15, 30, 45, 60) */}
          <View style={styles.presetsRow}>
            {presetValues.map((val) => (
              <TouchableOpacity
                key={val}
                style={[
                  styles.presetChip,
                  minutes === val && styles.presetChipActive,
                ]}
                onPress={() => setMinutes(val)}
              >
                <Text
                  style={[
                    styles.presetChipText,
                    minutes === val && styles.presetChipTextActive,
                  ]}
                >
                  {val}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Botão Registrar tempo */}
          <TouchableOpacity
            style={[
              styles.saveButton,
              minutes < 0 && { backgroundColor: "#FDF2F2" },
            ]}
            onPress={handleSave}
          >
            <Ionicons
              name="checkmark"
              size={18}
              color={minutes < 0 ? COLORS.overdue : COLORS.blue || "#007AFF"}
            />
            <Text
              style={[
                styles.saveButtonText,
                minutes < 0 && { color: COLORS.overdue },
              ]}
            >
              {minutes < 0 ? "Abater tempo" : "Registrar tempo"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
