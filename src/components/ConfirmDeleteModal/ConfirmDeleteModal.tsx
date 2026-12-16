import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { styles } from "./ConfirmDeleteModal.styles";

interface ConfirmDeleteModalProps {
  visible: boolean;
  taskTitle?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  visible,
  taskTitle,
  onCancel,
  onConfirm,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalBox}>
              {/* Cabeçalho */}
              <View style={styles.header}>
                <Text style={styles.title}>Excluir tarefa</Text>
                <TouchableOpacity style={styles.closeButton} onPress={onCancel}>
                  <Ionicons name="close" size={18} color={COLORS.textDark} />
                </TouchableOpacity>
              </View>

              {/* Mensagem de confirmação */}
              <Text style={styles.message}>
                Tem certeza de que deseja excluir{" "}
                {taskTitle ? (
                  <Text style={styles.taskHighlight}>"{taskTitle}"</Text>
                ) : (
                  "esta tarefa"
                )}
                ?
              </Text>

              {/* Botões de ação */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={onCancel}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={onConfirm}
                  activeOpacity={0.8}
                >
                  <Text style={styles.deleteButtonText}>Excluir</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
