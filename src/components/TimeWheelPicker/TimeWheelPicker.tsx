// src/components/TimeWheelPicker/TimeWheelPicker.tsx
import React, { useCallback } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { TimerPicker } from "react-native-timer-picker";

import { COLORS } from "@/constants/colors";

export interface TimeWheelValue {
  hours: number;
  minutes: number;
}

interface TimeWheelPickerProps {
  value: TimeWheelValue;
  onChange: (next: TimeWheelValue) => void;
  pickerKey?: string;
}

export const TimeWheelPicker: React.FC<TimeWheelPickerProps> = ({
  value,
  onChange,
  pickerKey = "time-wheel-picker",
}) => {
  const handleDurationChange = useCallback(
    (duration: { hours: number; minutes: number; seconds: number }) => {
      onChange({
        hours: duration.hours,
        minutes: duration.minutes,
      });
    },
    [onChange],
  );

  return (
    <GestureHandlerRootView style={styles.container}>
      <TimerPicker
        key={pickerKey}
        hideSeconds
        minuteInterval={1}
        initialValue={value}
        onDurationChange={handleDurationChange}
        padWithNItems={1}
        hourLabel="h"
        minuteLabel="min"
        styles={{
          backgroundColor: COLORS.secondWhite,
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
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
});
