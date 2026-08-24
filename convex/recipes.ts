import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { nutrientsSchema, recipeSchema } from "./shared/schemas";

export const get = query({
  args: {  },
  handler: async (ctx) => {
    const recipe = await ctx.db.query("recipes").collect();
    return recipe;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    nutrients: nutrientsSchema,
    source: v.union(v.literal("samsung"), v.literal("scan"), v.literal("manual")),
    createdAt: v.string()
  },
  handler: async (ctx, args) => {
    const recipeId = await ctx.db.insert("recipes", args);
    return recipeId;
  },
});

export const update = mutation({
  args: {
    id: v.id("recipes"),
    ...recipeSchema,
    source: v.union(v.literal("samsung"), v.literal("scan"), v.literal("manual")),
    createdAt: v.string()
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, args);
  },
});