import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors } from "../theme/colors";
import { calculateNutrition } from "../utils/nutrition";

type Tool = "Gym" | "Nutrition" | "AI" | "Account";

const exercises = [
  { name: "Bench Press", group: "Chest", equipment: "Barbell" },
  { name: "Incline Press", group: "Chest", equipment: "Dumbbell" },
  { name: "Push-ups", group: "Chest", equipment: "Bodyweight" },
  { name: "Lat Pulldown", group: "Back", equipment: "Cable" },
  { name: "Seated Row", group: "Back", equipment: "Cable" },
  { name: "Deadlift", group: "Back", equipment: "Barbell" },
  { name: "Squat", group: "Legs", equipment: "Barbell" },
  { name: "Leg Press", group: "Legs", equipment: "Machine" },
  { name: "Leg Curl", group: "Legs", equipment: "Machine" },
  { name: "Shoulder Press", group: "Shoulders", equipment: "Dumbbell" },
  { name: "Lateral Raise", group: "Shoulders", equipment: "Dumbbell" },
  { name: "Biceps Curl", group: "Arms", equipment: "Dumbbell" },
  { name: "Triceps Pushdown", group: "Arms", equipment: "Cable" },
  { name: "Plank", group: "Core", equipment: "Bodyweight" },
  { name: "Crunches", group: "Core", equipment: "Bodyweight" },
];

const groups = [
  "All",
  "Chest",
  "Back",
  "Legs",
  "Shoulders",
  "Arms",
  "Core",
];

function GymPreview() {
  const [group, setGroup] = useState("All");
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <>
      <View style={styles.darkCard}>
        <Text style={styles.whiteCaption}>
          STRENGTH TRAINING
        </Text>
        <Text style={styles.whiteTitle}>
          Build your routine
        </Text>
        <Text style={styles.whiteCaption}>
          {selected.length} exercises selected
        </Text>
      </View>

      <Text style={styles.heading}>
        Muscle groups
      </Text>

      <View style={styles.chips}>
        {groups.map((item) => (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{
              selected: group === item,
            }}
            onPress={() => setGroup(item)}
            style={[
              styles.chip,
              group === item && styles.activeChip,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                group === item && styles.whiteText,
              ]}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.heading}>
        Exercise library
      </Text>

      {exercises
        .filter(
          (item) =>
            group === "All" ||
            item.group === group,
        )
        .map((item) => {
          const added = selected.includes(item.name);

          return (
            <Pressable
              key={item.name}
              accessibilityRole="button"
              accessibilityState={{ selected: added }}
              onPress={() =>
                setSelected((previous) =>
                  added
                    ? previous.filter(
                        (name) => name !== item.name,
                      )
                    : [...previous, item.name],
                )
              }
              style={styles.exercise}
            >
              <View style={styles.exerciseText}>
                <Text style={styles.heading}>
                  {item.name}
                </Text>
                <Text style={styles.caption}>
                  {item.group} · {item.equipment}
                </Text>
              </View>

              <Text style={styles.actionText}>
                {added ? "Added" : "+ Add"}
              </Text>
            </Pressable>
          );
        })}

      <Text style={styles.caption}>
        Local routine preview. Workout sessions and
        routine persistence are planned for Phase 8.
      </Text>
    </>
  );
}

function NutritionPreview() {
  const [weight, setWeight] = useState("80");
  const [height, setHeight] = useState("180");
  const [age, setAge] = useState("23");
  const [sex, setSex] =
    useState<"male" | "female">("male");
  const [factor, setFactor] = useState(1.375);

  const result = calculateNutrition({
    weightKg: Number(weight),
    heightCm: Number(height),
    age: Number(age),
    sex,
    activityFactor: factor,
  });

  const levels = [
    { label: "Sedentary", value: 1.2 },
    { label: "Light", value: 1.375 },
    { label: "Moderate", value: 1.55 },
    { label: "Very active", value: 1.725 },
    { label: "Extra active", value: 1.9 },
  ];

  return (
    <>
      <View style={styles.darkCard}>
        <Text style={styles.whiteCaption}>
          DAILY ENERGY ESTIMATE
        </Text>
        <Text style={styles.whiteTitle}>
          {result?.maintenanceCalories ?? "--"} kcal
        </Text>
        <Text style={styles.whiteCaption}>
          BMR: {result?.bmr ?? "--"} kcal/day
        </Text>
      </View>

      <Text style={styles.heading}>
        Body profile
      </Text>

      {[
        { label: "Weight (kg)", value: weight, change: setWeight },
        { label: "Height (cm)", value: height, change: setHeight },
        { label: "Age", value: age, change: setAge },
      ].map((field) => (
        <View key={field.label}>
          <Text style={styles.caption}>
            {field.label}
          </Text>

          <TextInput
            accessibilityLabel={field.label}
            keyboardType="decimal-pad"
            value={field.value}
            onChangeText={field.change}
            style={styles.input}
          />
        </View>
      ))}

      <View style={styles.chips}>
        {(["male", "female"] as const).map(
          (item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{
                selected: sex === item,
              }}
              onPress={() => setSex(item)}
              style={[
                styles.chip,
                sex === item && styles.activeChip,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  sex === item && styles.whiteText,
                ]}
              >
                {item === "male" ? "Male" : "Female"}
              </Text>
            </Pressable>
          ),
        )}
      </View>

      <Text style={styles.heading}>
        Activity level
      </Text>

      <View style={styles.chips}>
        {levels.map((level) => (
          <Pressable
            key={level.value}
            accessibilityRole="button"
            accessibilityState={{
              selected: factor === level.value,
            }}
            onPress={() => setFactor(level.value)}
            style={[
              styles.chip,
              factor === level.value &&
                styles.activeChip,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                factor === level.value &&
                  styles.whiteText,
              ]}
            >
              {level.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {!result && (
        <Text style={styles.caption}>
          Enter valid adult profile measurements.
        </Text>
      )}

      <Text style={styles.caption}>
        Calculated locally using the Mifflin–St Jeor
        equation. Values are estimates. Food logging
        and nutrition persistence are not connected.
      </Text>
    </>
  );
}

function AssistantPreview() {
  const [question, setQuestion] = useState("");

  const examples = [
    "Explain my weekly progress",
    "Help me plan a workout",
    "Understand my calorie requirements",
  ];

  return (
    <>
      <View style={styles.darkCard}>
        <Text style={styles.whiteCaption}>
          GOBIT INTELLIGENCE
        </Text>
        <Text style={styles.whiteTitle}>
          Your fitness companion
        </Text>
        <Text style={styles.whiteCaption}>
          Assistant interface preview
        </Text>
      </View>

      {examples.map((example) => (
        <Pressable
          key={example}
          accessibilityRole="button"
          onPress={() => setQuestion(example)}
          style={styles.exercise}
        >
          <Text style={styles.heading}>
            {example}
          </Text>
        </Pressable>
      ))}

      <TextInput
        accessibilityLabel="Assistant question preview"
        placeholder="Ask GoBit..."
        placeholderTextColor={colors.muted}
        value={question}
        onChangeText={setQuestion}
        style={styles.input}
      />

      <Text style={styles.caption}>
        AI connectivity is not enabled. Questions
        are not transmitted or saved.
      </Text>
    </>
  );
}

function AccountPreview() {
  return (
    <>
      <View style={styles.darkCard}>
        <Text style={styles.whiteCaption}>
          YOUR ACCOUNT
        </Text>
        <Text style={styles.whiteTitle}>
          Guest athlete
        </Text>
        <Text style={styles.whiteCaption}>
          Local development profile
        </Text>
      </View>

      <View style={styles.exercise}>
        <View style={styles.exerciseText}>
          <Text style={styles.heading}>
            Sign in / Create account
          </Text>
          <Text style={styles.caption}>
            Authentication planned
          </Text>
        </View>
      </View>

      <View style={styles.darkCard}>
        <Text style={styles.whiteCaption}>
          MEMBERSHIP CONCEPT
        </Text>
        <Text style={styles.whiteTitle}>
          GoBit Plus
        </Text>
        <Text style={styles.whiteCaption}>
          Advanced insights, personalized routines
          and intelligent fitness guidance.
        </Text>
      </View>

      <Text style={styles.caption}>
        Account authentication and subscriptions
        are not enabled. No credentials or payments
        are collected.
      </Text>
    </>
  );
}

export default function FitnessTools() {
  const [tool, setTool] = useState<Tool | null>(null);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>
        Your fitness tools
      </Text>

      <View style={styles.toolRow}>
        {([
          { name: "Gym", detail: "Build routines", color: "#EEE8FA" },
          { name: "Nutrition", detail: "Energy calculator", color: "#E5F3E8" },
          { name: "Account", detail: "Your membership", color: "#FDEBDD" },
        ] as const).map((item) => (
          <Pressable
            key={item.name}
            accessibilityRole="button"
            onPress={() => setTool(item.name)}
            style={[
              styles.toolCard,
              { backgroundColor: item.color },
            ]}
          >
            <Text style={styles.heading}>
              {item.name}
            </Text>
            <Text style={styles.caption}>
              {item.detail}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open AI assistant preview"
        onPress={() => setTool("AI")}
        style={styles.assistant}
      >
        <Text style={styles.whiteText}>
          ✦ GoBit AI
        </Text>
      </Pressable>

      <Modal
        visible={tool !== null}
        animationType="slide"
        onRequestClose={() => setTool(null)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.title}>
                {tool}
              </Text>
              <Text style={styles.caption}>
                Development preview
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close preview"
              onPress={() => setTool(null)}
              style={styles.closeButton}
            >
              <Text style={styles.heading}>×</Text>
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            {tool === "Gym" && <GymPreview />}
            {tool === "Nutrition" && <NutritionPreview />}
            {tool === "AI" && <AssistantPreview />}
            {tool === "Account" && <AccountPreview />}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 18,
  },
  heading: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 5,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.text,
  },
  caption: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 19,
  },
  toolRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  toolCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    minHeight: 92,
    justifyContent: "center",
  },
  assistant: {
    alignSelf: "flex-end",
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    minHeight: 46,
    justifyContent: "center",
    borderRadius: 30,
    marginTop: 12,
  },
  whiteText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  modal: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 48,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  closeButton: {
    backgroundColor: colors.surface,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: 20,
    paddingBottom: 48,
  },
  darkCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 22,
    marginBottom: 20,
  },
  whiteCaption: {
    color: "#D1D5DB",
    fontSize: 12,
    lineHeight: 20,
  },
  whiteTitle: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "800",
    marginVertical: 10,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginVertical: 12,
  },
  chip: {
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeChip: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.text,
    fontWeight: "600",
    fontSize: 12,
  },
  exercise: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    gap: 8,
  },
  exerciseText: {
    flex: 1,
  },
  actionText: {
    color: colors.accent,
    fontWeight: "800",
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
    marginBottom: 12,
  },
});