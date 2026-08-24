import type { Nutrients } from "../../shared/nutrients";
export type { Meal, MealType } from "../../shared/meals";

const STORAGE_KEY = 'recipes';

export interface Recipe {
  source: "samsung" | "search" | "scan" | "manual";
  id: string;
  name: string;
  nutrients: Nutrients;
  createdAt: string;
}

export const getRecipes = (): Record<string, Recipe> => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : {};
};

export const addRecipe = (recipe: Recipe): void => {
  const recipes = getRecipes();
  recipes[recipe.id] = recipe;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
  window.dispatchEvent(new Event("recipes-changed"));
};

export const upsertRecipe = (updatedRecipe: Recipe): void => {
  const recipes = getRecipes();
  const existingRecipe = recipes[updatedRecipe.id];
  if (existingRecipe) {
    recipes[updatedRecipe.id] = updatedRecipe;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
  } else {
    recipes[updatedRecipe.id] = updatedRecipe;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
  }
  window.dispatchEvent(new Event("recipes-changed"));
};

export const deleteRecipe = (id: string): void => {
  const recipes = getRecipes();
  delete recipes[id];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
};

export const exportMeals = (): void => {
  const meals = getRecipes();
  const dataStr = JSON.stringify(meals, null, 2);
  const element = document.createElement('a');
  element.setAttribute('href', 'data:text/json;charset=utf-8,' + encodeURIComponent(dataStr));
  element.setAttribute('download', `meals-${new Date().toISOString().split('T')[0]}.json`);
  element.click();
};

export const importMeals = (jsonData: string): void => {
  const meals = JSON.parse(jsonData) as Record<string, Recipe>;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(meals));
};

export const getMealType = (date: Date): import("../../shared/meals").MealType => {
  const hour = date.getHours();
  if (hour >= 5 && hour < 10) return "breakfast";
  if (hour >= 12 && hour < 16) return "lunch";
  if (hour >= 17 && hour < 21) return "dinner";
  return "snack";
};