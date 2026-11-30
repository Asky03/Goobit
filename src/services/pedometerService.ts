
import { Pedometer } from "expo-sensors";

export type PedometerStatus =
  | "checking"
  | "available"
  | "permission-denied"
  | "unavailable"
  | "error";

export type PedometerStartResult = {
  subscription: ReturnType<typeof Pedometer.watchStepCount>;
  status: "available";
};

export async function isPedometerAvailable(): Promise<boolean> {
  try {
    return await Pedometer.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function startPedometerUpdates(
  onSteps: (steps: number) => void,
  onError?: (error: Error) => void,
): Promise<PedometerStartResult> {
  try {
    let permission = await Pedometer.getPermissionsAsync();

    if (!permission.granted && permission.canAskAgain) {
      permission = await Pedometer.requestPermissionsAsync();
    }

    if (!permission.granted) {
      throw new Error(
        "Physical activity permission denied. Enable it in Android app settings.",
      );
    }

    const available = await Pedometer.isAvailableAsync();

    if (!available) {
      throw new Error(
        "The device step counter is unavailable.",
      );
    }

    const subscription = Pedometer.watchStepCount((result) => {
      if (
        Number.isFinite(result.steps) &&
        result.steps >= 0
      ) {
        onSteps(Math.floor(result.steps));
      }
    });

    return {
      subscription,
      status: "available",
    };
  } catch (cause) {
    const error =
      cause instanceof Error
        ? cause
        : new Error("Unable to start step counting.");

    if (__DEV__) {
      console.warn("[GoBit Pedometer]", error.message);
    }

    onError?.(error);
    throw error;
  }
}
