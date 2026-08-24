import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { MEAL_TYPES } from "../shared/meals";

const mealTypeValidator = v.union(...MEAL_TYPES.map((type) => v.literal(type)));

const mealArgs = {
  type: mealTypeValidator,
  loggedAt: v.string(),
  recipeIds: v.array(v.id("recipes")),
  recipeAmounts: v.optional(v.record(v.id("recipes"), v.number())),
};

export const get = query({
  args: {},
  handler: async (ctx) => ctx.db.query("meals").collect(),
});

export const create = mutation({
  args: mealArgs,
  handler: async (ctx, args) => {
    return ctx.db.insert("meals", { ...args, name: args.type });
  },
});

export const update = mutation({
  args: {
    id: v.id("meals"),
    ...mealArgs,
  },
  handler: async (ctx, { id, ...args }) => {
    await ctx.db.patch(id, { ...args, name: args.type });
  },
});
