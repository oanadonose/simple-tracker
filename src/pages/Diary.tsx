import { useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LogMeal } from "@/components/log-meal/LogMeal";
import { type Recipe } from "@/utils/storage";
import { type Meal } from "../../shared/meals";
import { api } from "../../convex/_generated/api";
import { useQuery } from "convex/react";
import { LabelList, RadialBar, RadialBarChart, ResponsiveContainer } from "recharts";

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const addDays = (date: Date, amount: number) => new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + amount,
);

const isSameDay = (first: Date, second: Date) => startOfDay(first).getTime() === startOfDay(second).getTime();

const formatSelectedDate = (date: Date) => {
    const today = startOfDay(new Date());
    const difference = Math.round((date.getTime() - today.getTime()) / 86400000);
    if (difference === -1) return "yesterday";
    if (difference === 0) return "today";
    if (difference === 1) return "tomorrow";
    return new Intl.DateTimeFormat(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short",
    }).format(date).toLowerCase();
};

const parseNutrient = (value: string | null | undefined, amount: number) => {
    const parsedValue = Number.parseFloat(value ?? "0");
    return Number.isFinite(parsedValue) ? parsedValue * amount : 0;
};

const formatNutritionValue = (value: number) => Number.isInteger(value)
    ? String(value)
    : value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");

type NutritionTotals = {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
};

const getRecipeNutrition = (recipe: Recipe, amount: number): NutritionTotals => ({
    calories: parseNutrient(recipe.nutrients.calories, amount),
    protein: parseNutrient(recipe.nutrients.protein, amount),
    carbs: parseNutrient(recipe.nutrients.carbs, amount),
    fat: parseNutrient(recipe.nutrients.fat, amount),
    fiber: parseNutrient(recipe.nutrients.fiber, amount),
});

const getMealNutrition = (meal: Meal, recipes: Record<string, Recipe>) => meal.recipeIds.reduce(
    (totals, recipeId) => {
        const recipe = recipes[recipeId];
        if (!recipe) return totals;

        const nutrition = getRecipeNutrition(recipe, meal.recipeAmounts?.[recipeId] ?? 1);
        totals.calories += nutrition.calories;
        totals.protein += nutrition.protein;
        totals.carbs += nutrition.carbs;
        totals.fat += nutrition.fat;
        totals.fiber += nutrition.fiber;
        return totals;
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
);

const NutritionSummary = ({ nutrition }: { nutrition: NutritionTotals }) => (
    <div className="flex flex-col items-end gap-1 text-muted-foreground">
        <div className="text-sm">+{formatNutritionValue(nutrition.calories)}</div>
        <div className="text-xs">
            {formatNutritionValue(nutrition.protein)}p {formatNutritionValue(nutrition.carbs)}c {formatNutritionValue(nutrition.fat)}f {formatNutritionValue(nutrition.fiber)}fi
        </div>
    </div>
);

const NutritionOverview = ({ nutrition, date }: { nutrition: NutritionTotals; date: Date }) => {
    const nutritionLimits = {
        calories: 1200,
        carbs: (1200 * 0.4) / 4,
        protein: (1200 * 0.3) / 4,
        fat: (1200 * 0.3) / 9,
        fiber: 25,
    };
    const chartData: { nutrient: "carbs" | "fat" | "fiber" | "protein" | "calories"; value: number; fill: string }[] = [
        { nutrient: "carbs", value: nutrition.carbs, fill: "var(--color-chart-5)" },
        { nutrient: "fat", value: nutrition.fat, fill: "var(--color-chart-4)" },
        { nutrient: "fiber", value: nutrition.fiber, fill: "var(--color-chart-3)" },
        { nutrient: "protein", value: nutrition.protein, fill: "var(--color-chart-2)" },
        { nutrient: "calories", value: nutrition.calories, fill: "var(--color-chart-1)" },
    ];
    const normalizedData = chartData.map((entry) => ({
        ...entry,
        value: Math.min((entry.value / nutritionLimits[entry.nutrient]) * 100, 100),
    }));

    return (
        <section className="flex flex-col gap-3 rounded-md p-4">
            {/* <div>
                <h2 className="font-bold">daily overview</h2>
                <p className="text-xs text-muted-foreground">total nutrition for {formatSelectedDate(date)}</p>
            </div> */}
            <div className="flex flex-col items-center gap-3 sm:flex-row">
                <div className="h-40 w-full max-w-40">
                    <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart data={normalizedData} startAngle={-90} endAngle={270} innerRadius="20%" outerRadius="100%">
                            <RadialBar dataKey="value" background>
                                <LabelList dataKey="nutrient" position="insideStart" className="fill-black capitalize" fontSize={10} />
                            </RadialBar>
                        </RadialBarChart>
                    </ResponsiveContainer>
                </div>
                <NutritionSummary nutrition={nutrition} />
            </div>
        </section>
    );
};

export const Diary = () => {
    const mealDocuments = useQuery(api.meals.get, {});
    const recipeDocuments = useQuery(api.recipes.get, {});
    const meals = Object.fromEntries(
        (mealDocuments ?? []).map((meal) => [meal._id, { ...meal, id: meal._id }])
    ) as Record<string, Meal>;
    const recipes = Object.fromEntries(
        (recipeDocuments ?? []).map((recipe) => [recipe._id, { ...recipe, id: recipe._id }])
    ) as Record<string, Recipe>;
    const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()));
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
    const [editingMeal, setEditingMeal] = useState<Meal | undefined>();

    const orderedMeals = Object.values(meals)
        .filter((meal) => isSameDay(new Date(meal.loggedAt), selectedDate))
        .sort((a, b) => b.loggedAt.localeCompare(a.loggedAt));
    const dailyNutrition = orderedMeals.reduce(
        (totals, meal) => {
            const mealNutrition = getMealNutrition(meal, recipes);
            totals.calories += mealNutrition.calories;
            totals.protein += mealNutrition.protein;
            totals.carbs += mealNutrition.carbs;
            totals.fat += mealNutrition.fat;
            totals.fiber += mealNutrition.fiber;
            return totals;
        },
        { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
    );

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="previous day"
                    title="previous day"
                    onClick={() => setSelectedDate((date) => addDays(date, -1))}
                >
                    <ArrowLeft />
                </Button>
                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger render={<Button variant="ghost" className="text-base font-bold" />}>
                        {formatSelectedDate(selectedDate)}
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                        <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(date) => {
                                if (date) {
                                    setSelectedDate(startOfDay(date));
                                    setCalendarOpen(false);
                                }
                            }}
                        />
                    </PopoverContent>
                </Popover>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="next day"
                    title="next day"
                    onClick={() => setSelectedDate((date) => addDays(date, 1))}
                >
                    <ArrowRight />
                </Button>
            </div>

            <NutritionOverview nutrition={dailyNutrition} date={selectedDate} />

            {orderedMeals.length === 0 ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyMedia variant="icon"><CalendarDays /></EmptyMedia>
                        <EmptyTitle>no meals logged</EmptyTitle>
                        <EmptyDescription>nothing logged for {formatSelectedDate(selectedDate)}</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : orderedMeals.map((meal) => {
                const nutrition = getMealNutrition(meal, recipes);
                return (
                <article
                    key={meal.id}
                    className="flex cursor-pointer flex-col gap-3 rounded-md border p-4"
                    onClick={() => setEditingMeal(meal)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") setEditingMeal(meal);
                    }}
                    role="button"
                    tabIndex={0}
                >
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="font-bold">{meal.type}</h2>
                        <NutritionSummary nutrition={nutrition} />
                    </div>
                    <div className="flex flex-col gap-1 text-muted-foreground">
                        {meal.recipeIds.map((recipeId) => {
                            const recipe = recipes[recipeId];
                            const itemKey = `${meal.id}-${recipeId}`;
                            const isExpanded = expandedItems[itemKey] ?? false;
                            const amount = meal.recipeAmounts?.[recipeId] ?? 1;

                            return (
                                <div key={recipeId} className="flex flex-col">
                                    <button
                                        type="button"
                                        className="flex w-full items-center justify-between gap-3 py-1 text-left hover:text-foreground"
                                        aria-expanded={isExpanded}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            setExpandedItems((current) => ({ ...current, [itemKey]: !isExpanded }));
                                        }}
                                    >
                                        <span>{recipe?.name ?? "deleted recipe"}</span>
                                        {meal.recipeAmounts?.[recipeId] !== undefined && <span className="shrink-0">({amount}x)</span>}
                                    </button>
                                    {isExpanded && recipe && (
                                        <div className="border-l-2 pl-3">
                                            <NutritionSummary nutrition={getRecipeNutrition(recipe, amount)} />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </article>
                );
            })}
            {editingMeal && (
                <LogMeal
                    meal={editingMeal}
                    openProp
                    hideTrigger
                    onOpenChange={(open) => {
                        if (!open) setEditingMeal(undefined);
                    }}
                />
            )}
        </div>
    );
};