// src/components/Icon/index.tsx
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleProp, TextStyle } from "react-native";

interface IconProps {
  name: React.ComponentProps<typeof Ionicons>["name"];
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}

export const IconCalendar: React.FC<IconProps> = ({
  name,
  size = 18,
  color = COLORS.textDark,
  style,
}) => {
  return <Ionicons name={name} size={size} color={color} style={style} />;
};
