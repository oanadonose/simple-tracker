export const MEAL_TYPES = [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
] as const;

export type MealType = typeof MEAL_TYPES[number];

export interface Meal {
  id: string;
  type: MealType;
  loggedAt: string;
  recipeIds: string[];
  recipeAmounts?: Record<string, number>;
}
