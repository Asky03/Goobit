
import * as Location from "expo-location";
import { Platform } from "react-native";

export type WorkoutLocation = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
};

export async function requestLocationPermission(): Promise<void> {
  const permission =
    await Location.requestForegroundPermissionsAsync();

  if (!permission.granted) {
    throw new Error(
      "Location permission was denied. Allow location access in your phone settings.",
    );
  }

  const enabled = await Location.hasServicesEnabledAsync();

  if (!enabled && Platform.OS === "android") {
    try {
      await Location.enableNetworkProviderAsync();
    } catch {
      throw new Error(
        "Location is required to track your workout. Please turn it on and try again.",
      );
    }
  }

  const servicesEnabled =
    await Location.hasServicesEnabledAsync();

  if (!servicesEnabled) {
    throw new Error(
      "Location services are disabled. Please enable location and try again.",
    );
  }
}

export async function startLocationUpdates(
  onLocation: (location: WorkoutLocation) => void,
): Promise<Location.LocationSubscription> {
  await requestLocationPermission();

  return Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      timeInterval: 1000,
      distanceInterval: 1,
      mayShowUserSettingsDialog: true,
    },
    (location) => {
      onLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
        timestamp: location.timestamp,
      });
    },
  );
}
