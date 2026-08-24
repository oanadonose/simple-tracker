import { v } from "convex/values";
import { NUTRIENT_KEYS } from "../../shared/nutrients";

const optionalNutrientsSchema = Object.fromEntries(
    NUTRIENT_KEYS
        .filter((key) => key !== "calories")
        .map((key) => [key, v.optional(v.string())])
);

export const nutrientsSchema = v.object({
    calories: v.string(),
    ...optionalNutrientsSchema,
});

export const recipeSchema = {
    name: v.string(),
    nutrients: nutrientsSchema,
    source: v.union(v.literal("samsung"), v.literal("scan"), v.literal("manual")),
    createdAt: v.string()
};