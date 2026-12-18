// src/components/ExecutionModal/ExecutionModal.tsx
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { Modal, Text, TouchableOpacity, View } from "react-native";
import { styles } from "./ExecutionModal.styles";

interface ExecutionModalProps {
  visible: boolean;
  taskTitle?: string;
  onClose: () => void;
  onStartTimer: (totalSeconds: number) => void;
}

const PRESETS = [
  { label: "00:10:00", seconds: 600 },
  { label: "00:15:00", seconds: 900 },
  { label: "00:30:00", seconds: 1800 },
];

export const ExecutionModal: React.FC<ExecutionModalProps> = ({
  visible,
  taskTitle,
  onClose,
  onStartTimer,
}) => {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(30);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (visible) {
      setHours(0);
      setMinutes(30);
      setSeconds(0);
    }
  }, [visible]);

  const totalSeconds = hours * 3600 + minutes * 60 + seconds;

  const changeHour = (delta: number) => setHours((p) => (p + delta + 100) % 100);
  const changeMinute = (delta: number) => setMinutes((p) => (p + delta + 60) % 60);
  const changeSecond = (delta: number) => setSeconds((p) => (p + delta + 60) % 60);

  const applyPreset = (sec: number) => {
    setHours(Math.floor(sec / 3600));
    setMinutes(Math.floor((sec % 3600) / 60));
    setSeconds(sec % 60);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>Configurar Cronômetro</Text>
          {taskTitle && <Text style={styles.taskTitle}>{taskTitle}</Text>}

          <View style={{ flexDirection: "row", justifyContent: "space-around", marginTop: 16 }}>
            <Text style={{ color: "#888" }}>Horas</Text>
            <Text style={{ color: "#888" }}>Minutos</Text>
            <Text style={{ color: "#888" }}>Segundos</Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-around", marginVertical: 12 }}>
            <TimeColumn value={hours} onUp={() => changeHour(1)} onDown={() => changeHour(-1)} />
            <Text style={{ fontSize: 32, fontWeight: "bold", color: "#fff" }}>:</Text>
            <TimeColumn value={minutes} onUp={() => changeMinute(1)} onDown={() => changeMinute(-1)} />
            <Text style={{ fontSize: 32, fontWeight: "bold", color: "#fff" }}>:</Text>
            <TimeColumn value={seconds} onUp={() => changeSecond(1)} onDown={() => changeSecond(-1)} />
          </View>

          <View style={{ flexDirection: "row", justifyContent: "space-between", marginVertical: 16 }}>
            {PRESETS.map((p) => {
              const active = totalSeconds === p.seconds;
              return (
                <TouchableOpacity
                  key={p.seconds}
                  onPress={() => applyPreset(p.seconds)}
                  style={{
                    paddingVertical: 10,
                    paddingHorizontal: 14,
                    borderRadius: 999,
                    backgroundColor: active ? "#1E3A5F" : "#2C2C2E",
                    borderWidth: active ? 1 : 0,
                    borderColor: "#4A90E2",
                  }}
                >
                  <Text style={{ color: "#fff", fontWeight: "600" }}>{p.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            disabled={totalSeconds <= 0}
            onPress={() => {
              onStartTimer(totalSeconds);
              onClose();
            }}
            style={{
              alignSelf: "center",
              backgroundColor: "#3B82F6",
              width: 110,
              height: 110,
              borderRadius: 55,
              alignItems: "center",
              justifyContent: "center",
              marginTop: 8,
              opacity: totalSeconds <= 0 ? 0.4 : 1,
            }}
          >
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "bold" }}>Start</Text>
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
  <View style={{ alignItems: "center" }}>
    <TouchableOpacity onPress={onUp} style={{ padding: 8 }}>
      <Ionicons name="chevron-up" size={26} color="#3B82F6" />
    </TouchableOpacity>
    <Text style={{ fontSize: 36, fontWeight: "bold", color: "#fff", marginVertical: 6 }}>
      {String(value).padStart(2, "0")}
    </Text>
    <TouchableOpacity onPress={onDown} style={{ padding: 8 }}>
      <Ionicons name="chevron-down" size={26} color="#3B82F6" />
    </TouchableOpacity>
  </View>
);