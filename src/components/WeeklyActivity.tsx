import React from "react";
import {
  StyleSheet,
  Text,
  View,
} from "react-native";

import type { Activity } from "../types/activity";
import { colors } from "../theme/colors";

type Props = {
  activities: Activity[];
};

export default function WeeklyActivity({
  activities,
}: Props) {
  const today = new Date();

  const days = Array.from(
    { length: 7 },
    (_, index) => {
      const date = new Date(today);

      date.setDate(
        today.getDate() - (6 - index),
      );

      const minutes = activities
        .filter(
          (activity) =>
            new Date(
              activity.date,
            ).toDateString() ===
            date.toDateString(),
        )
        .reduce(
          (total, activity) =>
            total + activity.duration,
          0,
        );

      return {
        label: date.toLocaleDateString(
          "en-US",
          { weekday: "short" },
        ),
        minutes,
      };
    },
  );

  const maximum = Math.max(
    1,
    ...days.map((day) => day.minutes),
  );

  const total = days.reduce(
    (sum, day) => sum + day.minutes,
    0,
  );

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>
        LAST 7 DAYS
      </Text>

      <Text style={styles.total}>
        {Math.round(total)} min
      </Text>

      <Text style={styles.subtitle}>
        Recorded activity duration
      </Text>

      <View style={styles.chart}>
        {days.map((day, index) => (
          <View
            key={index}
            style={styles.column}
            accessible
            accessibilityLabel={
              `${day.label}, ${day.minutes} minutes`
            }
          >
            <Text style={styles.value}>
              {Math.round(day.minutes)}
            </Text>

            <View style={styles.track}>
              <View
                style={[
                  styles.bar,
                  {
                    height:
                      `${(day.minutes / maximum) * 100}%`,
                    backgroundColor:
                      index === 6
                        ? colors.accent
                        : colors.primary,
                  },
                ]}
              />
            </View>

            <Text style={styles.day}>
              {day.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    marginBottom: 16,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.secondary,
    letterSpacing: 1,
  },
  total: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.text,
    marginTop: 8,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 12,
    marginBottom: 20,
  },
  chart: {
    flexDirection: "row",
    gap: 10,
  },
  column: {
    flex: 1,
    alignItems: "center",
  },
  track: {
    width: "75%",
    height: 85,
    backgroundColor: colors.background,
    borderRadius: 7,
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  bar: {
    width: "100%",
    borderRadius: 7,
  },
  value: {
    fontSize: 10,
    color: colors.secondary,
    marginBottom: 5,
  },
  day: {
    fontSize: 10,
    color: colors.secondary,
    marginTop: 8,
  },
});