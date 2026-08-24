export const NUTRIENT_KEYS = [
  "calories",
  "fat",
  "carbs",
  "protein",
  "sodium",
  "sugars",
  "fiber",
] as const;

export type NutrientKey = typeof NUTRIENT_KEYS[number];
export type OptionalNutrientKey = Exclude<NutrientKey, "calories">;

export type Nutrients = {
  calories: string;
} & Partial<Record<OptionalNutrientKey, string>>;

export const MANUAL_NUTRIENT_KEYS = [
  "calories",
  "protein",
  "fiber",
  "fat",
  "carbs",
] as const satisfies readonly NutrientKey[];
