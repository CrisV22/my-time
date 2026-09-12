// src/app/index.tsx
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Calendar } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";

import { IconCalendar } from "@/components/IconCalendar";
import { COLORS } from "@/constants/colors";
import { getFormattedTodayText, getTodayString } from "@/utils/dateUtils";
import {
  calendarTheme,
  getMarkedDatesConfig,
  styles,
} from "../styles/index.styles";

export default function HomeScreen() {
  const router = useRouter();

  const todayDateStr = getTodayString();
  const todayFormattedText = getFormattedTodayText();

  const [selectedDate, setSelectedDate] = useState(todayDateStr);

  const handleNavigateToDay = (dateStr: string) => {
    router.push(`/day/${dateStr}`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <Text style={styles.mainTitle}>Meu Dia</Text>
        <Text style={styles.subtitle}>
          Planeje com calma, respeite seus limites e durma no horário.
        </Text>

        {/* Card do Dia Atual */}
        <View style={styles.todayCard}>
          <View style={styles.todayLeftContent}>
            <Text style={styles.todayLabel}>Hoje</Text>
            <Text style={styles.todayDateText}>{todayFormattedText}</Text>
          </View>

          <TouchableOpacity
            style={styles.planButton}
            activeOpacity={0.8}
            onPress={() => handleNavigateToDay(todayDateStr)}
          >
            <IconCalendar
              name="calendar-outline"
              color={COLORS.white}
              style={styles.planIcon}
            />
            <Text style={styles.planButtonText}>Planejar</Text>
          </TouchableOpacity>
        </View>

        {/* Título da Seção do Calendário */}
        <Text style={styles.sectionTitle}>Escolha um dia</Text>

        {/* Card do Calendário */}
        <View style={styles.calendarCard}>
          <Calendar
            current={todayDateStr}
            onDayPress={(day) => {
              setSelectedDate(day.dateString);
              handleNavigateToDay(day.dateString);
            }}
            enableSwipeMonths={true}
            renderArrow={(direction) => (
              <View style={styles.arrowContainer}>
                <Ionicons
                  name={
                    direction === "left" ? "chevron-back" : "chevron-forward"
                  }
                  size={18}
                  color={COLORS.blue}
                />
              </View>
            )}
            markedDates={getMarkedDatesConfig(selectedDate)}
            theme={calendarTheme}
          />
        </View>

        {/* Rodapé Informativo */}
        <Text style={styles.footerText}>
          Toque em um dia para definir objetivos, tarefas e o horário de
          encerar.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
