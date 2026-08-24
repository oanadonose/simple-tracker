import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { nutrientsSchema, recipeSchema } from "./shared/schemas";

export default defineSchema({
  users: defineTable({
    username: v.id("users"),
    password: v.string(),
    goals: nutrientsSchema,
  }),
  recipes: defineTable(recipeSchema),
  meals: defineTable({
    name: v.string(),
    type: v.union(v.literal("breakfast"), v.literal("lunch"), v.literal("dinner"), v.literal("snack")),
    loggedAt: v.string(),
    recipeIds: v.array(v.id("recipes")),
    recipeAmounts: v.optional(v.record(v.id("recipes"), v.number()))
  })
});
