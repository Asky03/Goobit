export type NutritionProfile = {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: "male" | "female";
  activityFactor: number;
};

export function calculateNutrition(
  profile: NutritionProfile,
) {
  const {
    weightKg,
    heightCm,
    age,
    sex,
    activityFactor,
  } = profile;

  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    !Number.isFinite(age) ||
    weightKg < 25 ||
    weightKg > 350 ||
    heightCm < 100 ||
    heightCm > 250 ||
    age < 18 ||
    age > 100 ||
    ![1.2, 1.375, 1.55, 1.725, 1.9].includes(
      activityFactor,
    )
  ) {
    return null;
  }

  const bmr =
    10 * weightKg +
    6.25 * heightCm -
    5 * age +
    (sex === "male" ? 5 : -161);

  return {
    bmr: Math.round(bmr),
    maintenanceCalories: Math.round(
      bmr * activityFactor,
    ),
  };
}