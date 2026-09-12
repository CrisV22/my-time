// src/components/TimePrecisionCard/TimePrecisionCard.tsx
import React from "react";
import { Text, View } from "react-native";
import { styles } from "./TimePrecisionCard.styles";

interface TimePrecisionCardProps {
  precisionText?: string;
  timeSpentText?: string;
}

export const TimePrecisionCard: React.FC<TimePrecisionCardProps> = ({
  precisionText = "--",
  timeSpentText = "0min de 0min",
}) => {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Precisão do tempo</Text>
      <Text style={styles.precisionValue}>{precisionText}</Text>
      <Text style={styles.cardFooterText}>{timeSpentText}</Text>
    </View>
  );
};
