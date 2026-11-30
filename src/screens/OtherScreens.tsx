import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { LocationSubscription } from "expo-location";

import ActivityCard from "../components/ActivityCard";
import StatCard from "../components/StatCard";
import { colors } from "../theme/colors";
import type { Activity, ActivityType } from "../types/activity";
import { calculateActivitySummary } from "../utils/activity";
import {
  calculateDistanceMeters,
  calculatePaceMinutesPerKm,
  calculateSpeedKmh,
  formatDuration,
} from "../utils/tracking";
import type { WorkoutLocation } from "../services/locationService";
import { startLocationUpdates } from "../services/locationService";
import { startPedometerUpdates } from "../services/pedometerService";

type HistoryProps = {
  activities: Activity[];
  onEdit: (activity: Activity) => void;
  onDelete: (id: string) => void;
};

type InsightsProps = {
  activities: Activity[];
};

type TrackProps = {
  onSaveActivity: (activity: Activity) => void;
};

type TrackingStatus = "idle" | "running" | "paused";

const WORKOUT_TYPES: ActivityType[] = [
  "Running",
  "Walking",
  "Cycling",
];

export function HistoryScreen({
  activities,
  onEdit,
  onDelete,
}: HistoryProps) {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Activity history</Text>
        <Text style={styles.subtitle}>
          Review and manage your recorded activities.
        </Text>

        {activities.length === 0 ? (
          <Text style={styles.empty}>No activities recorded yet.</Text>
        ) : (
          activities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function TrackScreen({ onSaveActivity }: TrackProps) {
  const [status, setStatus] = useState<TrackingStatus>("idle");
  const [activityType, setActivityType] =
    useState<ActivityType>("Running");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [steps, setSteps] = useState(0);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsReady, setGpsReady] = useState(false);
  const [stepCounterAvailable, setStepCounterAvailable] = useState<
    boolean | null
  >(null);
  const [message, setMessage] = useState(
    "Choose an activity and start your workout outdoors for best GPS results.",
  );

  const statusRef = useRef<TrackingStatus>("idle");
  const locationSubscriptionRef =
    useRef<LocationSubscription | null>(null);
  const pedometerSubscriptionRef =
    useRef<Awaited<ReturnType<typeof startPedometerUpdates>> | null>(null);
  const lastLocationRef = useRef<WorkoutLocation | null>(null);
  const distanceRef = useRef(0);
  const stepsRef = useRef(0);
  const stepsBeforeSubscriptionRef = useRef(0);
  const elapsedRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const startRequestRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      locationSubscriptionRef.current?.remove();
      pedometerSubscriptionRef.current?.subscription.remove();
      locationSubscriptionRef.current = null;
      pedometerSubscriptionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (status !== "running") {
      return;
    }

    const timer = setInterval(() => {
      if (startedAtRef.current !== null) {
        const nextElapsed =
          elapsedRef.current +
          Math.floor((Date.now() - startedAtRef.current) / 1000);

        setElapsedSeconds(nextElapsed);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [status]);


const releaseSubscriptions = () => {
  locationSubscriptionRef.current?.remove();

  pedometerSubscriptionRef.current?.subscription.remove();

  locationSubscriptionRef.current = null;
  pedometerSubscriptionRef.current = null;
};


const handleLocation = (location: WorkoutLocation) => {
  if (statusRef.current !== "running") {
    return;
  }

  setGpsAccuracy(location.accuracy);

  if (
    !Number.isFinite(location.latitude) ||
    !Number.isFinite(location.longitude) ||
    !Number.isFinite(location.timestamp) ||
    Math.abs(location.latitude) > 90 ||
    Math.abs(location.longitude) > 180 ||
    Math.abs(Date.now() - location.timestamp) > 10000
  ) {
    return;
  }

  if (
    location.accuracy === null ||
    !Number.isFinite(location.accuracy) ||
    location.accuracy < 0 ||
    location.accuracy > 35
  ) {
    setGpsReady(false);
    setMessage("Weak GPS signal. Move to an open area.");
    return;
  }

  const previous = lastLocationRef.current;

  if (!previous) {
    lastLocationRef.current = location;
    setGpsReady(true);
    setMessage("GPS ready. Start moving.");
    return;
  }

  const elapsedMs =
    location.timestamp - previous.timestamp;

  if (elapsedMs <= 0) {
    return;
  }

  if (elapsedMs > 30000) {
    lastLocationRef.current = location;
    setGpsReady(true);
    setMessage("GPS reference refreshed.");
    return;
  }

  const segmentMeters =
    calculateDistanceMeters(previous, location);

  if (!Number.isFinite(segmentMeters)) {
    return;
  }

  const maximumSpeed =
    activityType === "Walking"
      ? 4
      : activityType === "Running"
        ? 12
        : 30;

  const segmentSpeed =
    segmentMeters / (elapsedMs / 1000);

  if (segmentSpeed > maximumSpeed) {
    setMessage("Ignoring an abnormal GPS reading.");
    return;
  }

  setGpsReady(true);

  const minimumMovement = Math.max(
    2,
    location.accuracy * 0.2,
  );

  if (segmentMeters < minimumMovement) {
    setMessage("GPS ready. Waiting for movement.");
    return;
  }

  distanceRef.current += segmentMeters;
  lastLocationRef.current = location;

  setDistanceMeters(distanceRef.current);
  setMessage("GPS connected. Tracking your workout.");
};


  const startWorkout = async () => {
    if (startRequestRef.current || statusRef.current === "running") {
      return;
    }

    startRequestRef.current = true;
    setMessage("Requesting location permission and starting GPS…");

    try {
      const locationSubscription = await startLocationUpdates(handleLocation);

      if (!mountedRef.current) {
        locationSubscription.remove();
        return;
      }

      locationSubscriptionRef.current = locationSubscription;
      lastLocationRef.current = null;
      setGpsReady(false);
      setGpsAccuracy(null);

      // Step counting is optional: a missing pedometer must not stop GPS.
      try {
        const pedometerSubscription = await startPedometerUpdates(
          (sensorSteps) => {
            if (statusRef.current !== "running") {
              return;
            }

            const totalSteps =
              stepsBeforeSubscriptionRef.current + sensorSteps;

            stepsRef.current = totalSteps;
            setSteps(totalSteps);
            setStepCounterAvailable(true);
          },
        );


if (!mountedRef.current) {
  pedometerSubscription.subscription.remove();
  locationSubscription.remove();
  return;
}


        pedometerSubscriptionRef.current = pedometerSubscription;
        setStepCounterAvailable(true);
      } catch (error) {
  setStepCounterAvailable(false);

  if (__DEV__) {
    console.warn(
      "[GoBit Tracking]",
      error instanceof Error
        ? error.message
        : "Step counting unavailable.",
    );
  }
}

      startedAtRef.current = Date.now();
      statusRef.current = "running";
      setStatus("running");
      setMessage("Workout in progress. Keep the app open.");
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Unable to start GPS tracking.";

      setMessage(errorMessage);
      Alert.alert("Unable to start workout", errorMessage);
      releaseSubscriptions();
    } finally {
      startRequestRef.current = false;
    }
  };

  const pauseWorkout = () => {
    if (statusRef.current !== "running") {
      return;
    }

    if (startedAtRef.current !== null) {
      elapsedRef.current += Math.floor(
        (Date.now() - startedAtRef.current) / 1000,
      );
    }

    startedAtRef.current = null;
    stepsBeforeSubscriptionRef.current = stepsRef.current;
    statusRef.current = "paused";
    setStatus("paused");
    setElapsedSeconds(elapsedRef.current);
    releaseSubscriptions();
    lastLocationRef.current = null;
    setMessage("Workout paused.");
  };

  const resumeWorkout = async () => {
    if (statusRef.current !== "paused") {
      return;
    }

    await startWorkout();
  };

  const resetWorkout = () => {
    releaseSubscriptions();
    statusRef.current = "idle";
    setStatus("idle");
    lastLocationRef.current = null;
    distanceRef.current = 0;
    stepsRef.current = 0;
    stepsBeforeSubscriptionRef.current = 0;
    elapsedRef.current = 0;
    startedAtRef.current = null;
    setElapsedSeconds(0);
    setDistanceMeters(0);
    setSteps(0);
    setGpsReady(false);
    setGpsAccuracy(null);
    setStepCounterAvailable(null);
  };

  const stopWorkout = () => {
    if (statusRef.current === "idle") {
      return;
    }

    const finalElapsed =
      statusRef.current === "running" && startedAtRef.current !== null
        ? elapsedRef.current +
          Math.floor((Date.now() - startedAtRef.current) / 1000)
        : elapsedRef.current;

    const finalDistanceKm = distanceRef.current / 1000;

    releaseSubscriptions();
    statusRef.current = "idle";
    setStatus("idle");

    if (finalElapsed < 1 && finalDistanceKm < 0.01) {
      resetWorkout();
      setMessage("Workout discarded because no meaningful activity was recorded.");
      return;
    }

    const calorieRate =
      activityType === "Running" ? 10 :
      activityType === "Cycling" ? 8 : 4;

    const completedActivity: Activity = {
      id: `workout-${Date.now()}`,
      name: `${activityType} workout`,
      type: activityType,
      duration: Math.max(1, Math.round(finalElapsed / 60)),
      calories: Math.round((finalElapsed / 60) * calorieRate),
      date: new Date().toISOString().slice(0, 10),
      distanceKm: Number(finalDistanceKm.toFixed(2)),
    };

    Alert.alert(
      "Finish workout?",
      `Save ${formatDuration(finalElapsed)} of ${activityType.toLowerCase()}?`,
      [
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            resetWorkout();
            setMessage("Workout discarded.");
          },
        },
        {
          text: "Save workout",
          onPress: () => {
            onSaveActivity(completedActivity);
            resetWorkout();
            setMessage("Workout submitted. Check your activity list to confirm saving.");
          },
        },
      ],
    );
  };

  const elapsedForMetrics = elapsedSeconds;

  const distanceKm = distanceMeters / 1000;
  const speedKmh = calculateSpeedKmh(
    distanceMeters,
    elapsedForMetrics,
  );
  const pace = calculatePaceMinutesPerKm(
    distanceMeters,
    elapsedForMetrics,
  );

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Track activity</Text>
        <Text style={styles.subtitle}>
          Track a foreground workout using your phones GPS and, where
          available, its step counter.
        </Text>

        <Text style={styles.sectionTitle}>Activity type</Text>
        <View style={styles.typeRow}>
          {WORKOUT_TYPES.map((type) => (
            <Pressable
              key={type}
              accessibilityRole="button"
              accessibilityState={{ selected: activityType === type }}
              disabled={status !== "idle"}
              onPress={() => { if (!startRequestRef.current) setActivityType(type); }}
              style={[
                styles.typeButton,
                activityType === type && styles.typeButtonSelected,
                status !== "idle" && styles.disabledButton,
              ]}
            >
              <Text
                style={[
                  styles.typeButtonText,
                  activityType === type && styles.typeButtonTextSelected,
                ]}
              >
                {type}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.timerCard}>
          <Text style={styles.metricLabel}>Elapsed time</Text>
          <Text style={styles.timer}>
            {formatDuration(elapsedForMetrics)}
          </Text>
          <Text style={styles.statusText}>
            {status === "running"
              ? "WORKOUT IN PROGRESS"
              : status === "paused"
                ? "WORKOUT PAUSED"
                : "READY TO START"}
          </Text>
        </View>

        <View style={styles.metricGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Distance</Text>
            <Text style={styles.metricValue}>{distanceKm.toFixed(2)} km</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Steps</Text>
            <Text style={styles.metricValue}>{stepCounterAvailable === false ? "N/A" : steps}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Avg pace</Text>
            <Text style={styles.metricValue}>{distanceMeters >= 10 && elapsedSeconds >= 5 ? `${pace} /km` : "-- /km"}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Avg speed</Text>
            <Text style={styles.metricValue}>{distanceMeters >= 10 && elapsedSeconds >= 5 ? `${speedKmh.toFixed(1)} km/h` : "-- km/h"}</Text>
          </View>
        </View>

        <View style={styles.statusCard}>
          <Text style={styles.statusCardTitle}>Sensor status</Text>
          <Text style={styles.statusCardText}>
            GPS: {gpsReady ? "Receiving usable location" : "Waiting for a usable fix"}
          </Text>
          <Text style={styles.statusCardText}>
            Accuracy: {gpsAccuracy === null ? "Not available" : `${Math.round(gpsAccuracy)} m`}
          </Text>
          <Text style={styles.statusCardText}>
            Pedometer: {stepCounterAvailable === null
              ? "Not checked"
              : stepCounterAvailable
                ? "Available"
                : "Unavailable"}
          </Text>
          <Text style={styles.message}>{message}</Text>
        </View>

        <Text style={styles.disclaimer}>
          Foreground tracking only. Keep GoBit open during your workout.
          Calories are illustrative estimates, not medical measurements.
          GPS distance may be inaccurate indoors or where signals are weak.
        </Text>
      </ScrollView>
      <View style={styles.workoutFooter}>
        <View style={styles.workoutControlRow}>
          {status !== "idle" && (
            <Pressable accessibilityRole="button" accessibilityLabel="Stop workout"
              onPress={() => { if (!startRequestRef.current) stopWorkout(); }}
              style={styles.circularStop}>
              <Text style={styles.stopSymbol}>■</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button"
            accessibilityLabel={status === "idle" ? "Start workout" : status === "running" ? "Pause workout" : "Resume workout"}
            onPress={() => {
              if (startRequestRef.current) return;
              if (status === "idle") void startWorkout();
              else if (status === "running") pauseWorkout();
              else void resumeWorkout();
            }}
            style={({ pressed }) => [styles.circularWorkout, pressed && { opacity: 0.8 }]}>
            <Text style={styles.workoutSymbol}>{status === "running" ? "Ⅱ" : "▶"}</Text>
          </Pressable>
        </View>
        <Text style={styles.workoutControlLabel}>
          {status === "idle" ? "Start workout" : status === "running" ? "Pause workout" : "Resume workout"}
        </Text>
      </View>
    </SafeAreaView>
  );
}

export function InsightsScreen({ activities }: InsightsProps) {
  const summary = calculateActivitySummary(activities);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Your insights</Text>
        <Text style={styles.subtitle}>
          A summary of your recorded fitness activities.
        </Text>

        <View style={styles.stats}>
          <StatCard
            label="Activities"
            value={String(summary.totalActivities)}
            detail="Total recorded"
          />
          <StatCard
            label="Duration"
            value={`${summary.totalDurationMinutes} min`}
            detail="Combined duration"
          />
        </View>

        <View style={styles.stats}>
          <StatCard
            label="Calories"
            value={String(summary.totalCalories)}
            detail="Illustrative kcal"
          />
          <StatCard
            label="Distance"
            value={`${summary.totalDistanceKm.toFixed(1)} km`}
            detail="Recorded distance"
          />
        </View>

        <Text style={styles.note}>
          Activity summaries are calculated from available activity records.
          Calorie values are estimates and may vary with tracking accuracy.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

export function ProfileScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.subtitle}>
          Your GoBit preferences and app information.
        </Text>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>GoBit Fitness</Text>
          <Text style={styles.infoText}>
            A fitness tracking MVP built with React Native and Expo.
          </Text>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Privacy</Text>
          <Text style={styles.infoText}>
            Location is requested when you start a workout. This version uses
            foreground tracking only and does not upload GPS data to a server.
          </Text>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Data storage</Text>
          <Text style={styles.infoText}>
            Activities are stored in PostgreSQL through the GoBit REST API.
            Recently retrieved records are cached locally for viewing during
            connectivity interruptions.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 32,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 8,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 22,
  },
  empty: {
    color: colors.secondary,
    textAlign: "center",
    marginTop: 32,
    padding: 20,
  },
  stats: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 10,
  },
  typeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 18,
  },
  typeButton: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 5,
  },
  typeButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typeButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  typeButtonTextSelected: {
    color: "#FFFFFF",
  },
  disabledButton: {
    opacity: 0.65,
  },
  timerCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 22,
    marginBottom: 12,
  },
  metricLabel: {
    color: colors.secondary,
    fontSize: 12,
    marginBottom: 8,
  },
  timer: {
    color: "#FFFFFF",
    fontSize: 42,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  statusText: {
    color: "#D0D3DA",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 10,
    letterSpacing: 1,
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 12,
  },
  metricCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  metricValue: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  statusCardTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 10,
  },
  statusCardText: {
    color: colors.secondary,
    fontSize: 13,
    marginBottom: 5,
  },
  message: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  workoutFooter: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 12,
    alignItems: "center",
  },
  workoutControlRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 20,
  },
  circularWorkout: {
    width: 76, height: 76, borderRadius: 38, backgroundColor: colors.accent,
    alignItems: "center", justifyContent: "center", elevation: 3,
  },
  circularStop: {
    width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center",
  },
  workoutSymbol: { color: "#FFFFFF", fontSize: 30, fontWeight: "800" },
  stopSymbol: { color: "#FFFFFF", fontSize: 22 },
  workoutControlLabel: { color: colors.text, fontSize: 13, fontWeight: "700", marginTop: 8 },
  disclaimer: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 14,
  },
  note: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
  },
  infoTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 8,
  },
  infoText: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 21,
  },
});
