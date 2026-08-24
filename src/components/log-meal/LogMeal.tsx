import { useEffect, useState } from "react";
import { Barcode, ChevronLeft, ChevronRight, Clock3, ListPlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { UpsertRecipe } from "@/components/add-new-recipe/AddNewRecipe";
import { getMealType, type Recipe } from "@/utils/storage";
import { MEAL_TYPES, type Meal, type MealType } from "../../../shared/meals";
import { api } from "../../../convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import type { Id } from "../../../convex/_generated/dataModel";

const mealTypes: readonly MealType[] = MEAL_TYPES;
const amountPresets = [
  { label: "1/3", value: "0.3333" },
  { label: "1/2", value: "0.5" },
  { label: "1/4", value: "0.25" },
] as const;

const toDateTimeLocal = (date: Date) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

interface SwipeableRecipeProps {
  recipe: Recipe;
  amount: string;
  onDelete: () => void;
}

const SwipeableRecipe = ({ recipe, amount, onDelete }: SwipeableRecipeProps) => {
  const [startX, setStartX] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    setStartX(event.clientX);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (startX === null) return;
    setOffset(Math.min(0, event.clientX - startX));
  };

  const handlePointerUp = () => {
    if (offset < -80) {
      onDelete();
    } else {
      setOffset(0);
    }
    setStartX(null);
  };

  return (
    <div className="relative overflow-hidden rounded-md border bg-destructive/10">
      <div className="absolute inset-y-0 right-0 flex w-20 items-center justify-center text-destructive">
        <Trash2 className="size-4" />
      </div>
      <div
        className="relative flex touch-pan-y items-center justify-between gap-3 bg-background p-3 transition-transform"
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <span className="truncate">{recipe.name}</span>
        <span className="shrink-0 text-muted-foreground">{amount}x · {recipe.nutrients.calories} cal</span>
      </div>
    </div>
  );
};

interface LogMealProps {
  triggerContent?: string;
  meal?: Meal;
  openProp?: boolean;
  hideTrigger?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const LogMeal = ({ triggerContent = "meal", meal, openProp, hideTrigger = false, onOpenChange }: LogMealProps) => {
  const recipeDocuments = useQuery(api.recipes.get, {});
  const createMeal = useMutation(api.meals.create);
  const updateMeal = useMutation(api.meals.update);
  const [open, setOpen] = useState(openProp ?? false);
  const [step, setStep] = useState<1 | 2>(1);
  const [loggedAt, setLoggedAt] = useState(() => meal ? toDateTimeLocal(new Date(meal.loggedAt)) : toDateTimeLocal(new Date()));
  const [mealType, setMealType] = useState<MealType>(() => meal?.type ?? getMealType(new Date()));
  const recipes = Object.fromEntries(
    (recipeDocuments ?? []).map((recipe) => [recipe._id, { ...recipe, id: recipe._id }])
  ) as Record<string, Recipe>;
  const [selectedRecipeIds, setSelectedRecipeIds] = useState<string[]>(meal?.recipeIds ?? []);
  const [recipeAmounts, setRecipeAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries((meal?.recipeIds ?? []).map((recipeId) => [recipeId, String(meal?.recipeAmounts?.[recipeId] ?? 1)]))
  );
  const [expandedRecipeId, setExpandedRecipeId] = useState<string | null>(null);
  const [itemSource, setItemSource] = useState("saved");
  const [newRecipeOpen, setNewRecipeOpen] = useState(false);

  useEffect(() => {
    if (openProp !== undefined) setOpen(openProp);
  }, [openProp]);

  const handleDateChange = (value: string) => {
    setLoggedAt(value);
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) setMealType(getMealType(date));
  };

  const addRecipeToMeal = (recipeId: string) => {
    setSelectedRecipeIds((current) => current.includes(recipeId) ? current : [...current, recipeId]);
    setRecipeAmounts((current) => ({ ...current, [recipeId]: current[recipeId] ?? "1" }));
    setExpandedRecipeId(recipeId);
  };

  const removeRecipeFromMeal = (recipeId: string) => {
    setSelectedRecipeIds((current) => current.filter((id) => id !== recipeId));
    setRecipeAmounts((current) => {
      const next = { ...current };
      delete next[recipeId];
      return next;
    });
    setExpandedRecipeId((current) => current === recipeId ? null : current);
  };

  const reset = () => {
    const now = new Date();
    setStep(1);
    setLoggedAt(toDateTimeLocal(now));
    setMealType(getMealType(now));
    setSelectedRecipeIds([]);
    setRecipeAmounts({});
    setExpandedRecipeId(null);
    setItemSource("saved");
    setNewRecipeOpen(false);
  };

  const handleSubmit = async () => {
    const mealInput = {
      type: mealType,
      loggedAt: new Date(loggedAt).toISOString(),
      recipeIds: selectedRecipeIds as Id<"recipes">[],
      recipeAmounts: Object.fromEntries(
        selectedRecipeIds.map((recipeId) => [recipeId, Number(recipeAmounts[recipeId] ?? "1")])
      ) as Record<Id<"recipes">, number>,
    };
    if (meal) {
      await updateMeal({ id: meal.id as Id<"meals">, ...mealInput });
    } else {
      await createMeal(mealInput);
    }
    setOpen(false);
    onOpenChange?.(false);
    reset();
  };

  const selectedRecipes = selectedRecipeIds
    .map((recipeId) => recipes[recipeId])
    .filter((recipe): recipe is Recipe => recipe !== undefined);

  return (
    <Drawer showSwipeHandle open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); onOpenChange?.(nextOpen); if (!nextOpen) reset(); }}>
      {!hideTrigger && <DrawerTrigger render={<Button>{triggerContent}</Button>} />}
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{step === 1 ? "log meal" : "add items"}</DrawerTitle>
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {step === 1 ? (
            <div className="mx-auto flex max-w-md flex-col gap-4">
              <label className="flex flex-col gap-2">
                <span className="text-muted-foreground">meal type</span>
                <select
                  className="h-9 rounded-md border bg-background px-3"
                  value={mealType}
                  onChange={(event) => setMealType(event.target.value as MealType)}
                >
                  {mealTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-2">
                <span className="flex items-center gap-2 text-muted-foreground"><Clock3 className="size-4" /> date and time</span>
                <Input type="datetime-local" value={loggedAt} onChange={(event) => handleDateChange(event.target.value)} />
              </label>
            </div>
          ) : (
            <div className="mx-auto flex max-w-md flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">choose an item source</span>
                <Sheet>
                  <SheetTrigger render={<Button variant="outline" size="sm" />}>
                    <ListPlus />
                    added items ({selectedRecipes.length})
                  </SheetTrigger>
                  <SheetContent side="right" className="gap-0">
                    <SheetHeader>
                      <SheetTitle>added items</SheetTitle>
                    </SheetHeader>
                    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-6 pb-6">
                      {selectedRecipes.length === 0 ? (
                        <p className="text-muted-foreground">no items yet</p>
                      ) : (
                        selectedRecipes.map((recipe) => (
                          <SwipeableRecipe key={recipe.id} recipe={recipe} amount={recipeAmounts[recipe.id] ?? "1"} onDelete={() => removeRecipeFromMeal(recipe.id)} />
                        ))
                      )}
                    </div>
                  </SheetContent>
                </Sheet>
              </div>

              <Tabs
                value={itemSource}
                onValueChange={(value) => {
                  setItemSource(value);
                  if (value === "new-recipe") setNewRecipeOpen(true);
                }}
                className="w-full"
              >
                <TabsList className="w-full">
                  <TabsTrigger value="saved">saved</TabsTrigger>
                  <TabsTrigger value="new-recipe">new recipe</TabsTrigger>
                  <TabsTrigger value="scan">scan barcode</TabsTrigger>
                </TabsList>
                <TabsContent value="saved" className="mt-4 flex flex-col gap-2">
                  {Object.values(recipes).length === 0 ? (
                    <p className="text-muted-foreground">no saved recipes</p>
                  ) : (
                    Object.values(recipes).map((recipe) => (
                      <div key={recipe.id} className="flex flex-col gap-2">
                        {expandedRecipeId === recipe.id && (
                          <div className="flex items-center gap-2">
                            <Button variant="outline" className="min-w-0 flex-1 justify-start" onClick={() => addRecipeToMeal(recipe.id)}>
                              {recipe.name}
                            </Button>
                            <div className="flex items-center gap-0.5">
                              {amountPresets.map((preset) => (
                                <Button
                                  key={preset.label}
                                  variant="ghost"
                                  size="xs"
                                  className="px-1"
                                  onClick={() => setRecipeAmounts((current) => ({ ...current, [recipe.id]: preset.value }))}
                                >
                                  {preset.label}
                                </Button>
                              ))}
                            </div>
                            <Input
                              type="number"
                              min="0"
                              step="any"
                              value={recipeAmounts[recipe.id] ?? "1"}
                              onChange={(event) => setRecipeAmounts((current) => ({ ...current, [recipe.id]: event.target.value }))}
                              className="w-17"
                            />
                          </div>
                        )}
                        {expandedRecipeId !== recipe.id && (
                          <Button variant="outline" className="justify-start" onClick={() => addRecipeToMeal(recipe.id)}>
                            {recipe.name}
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </TabsContent>
                <TabsContent value="new-recipe" className="mt-4">
                  <UpsertRecipe
                    openProp={newRecipeOpen}
                    hideTrigger
                    onOpenChange={(nextOpen) => {
                      setNewRecipeOpen(nextOpen);
                      if (!nextOpen) setItemSource("saved");
                    }}
                    onAddRecipe={(recipe) => {
                      addRecipeToMeal(recipe.id);
                    }}
                  />
                </TabsContent>
                <TabsContent value="scan" className="mt-4 flex flex-col items-center gap-3 text-center">
                  <Barcode className="size-8 text-muted-foreground" />
                  <p className="text-muted-foreground">barcode scanning is not available yet</p>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </div>

        <DrawerFooter>
          {step === 1 ? (
            <Button onClick={() => setStep(2)}><ChevronRight /> next</Button>
          ) : (
            <>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={handleSubmit} disabled={selectedRecipeIds.length === 0}>submit</Button>
                <Button className="flex-1" variant="outline" onClick={() => setStep(1)}><ChevronLeft /> back</Button>
              </div>
            </>
          )}
          <DrawerClose render={<Button variant="ghost" />}>cancel</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

