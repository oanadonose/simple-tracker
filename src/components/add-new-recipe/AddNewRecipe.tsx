import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { type Recipe } from "@/utils/storage";
import { parseSamsungNutrientsDump } from "@/utils/parsers";
import { api } from "../../../convex/_generated/api";
import { useMutation } from "convex/react";
import { MANUAL_NUTRIENT_KEYS } from "../../../shared/nutrients";

interface SelectItem {
    label: string;
    value: string;
};

const sourceTypes: SelectItem[] = [
  { label: "samsung food", value: "samsung" },
  { label: "manual", value: "manual" }
]

const manualNutrientFields = MANUAL_NUTRIENT_KEYS;
type ManualNutrient = typeof manualNutrientFields[number];

{/* <Select items={items}>
  <SelectTrigger className="w-[180px]">
    <SelectValue placeholder="Theme" />
  </SelectTrigger>
  <SelectContent>
    <SelectGroup>
      {items.map((item) => (
        <SelectItem key={item.value} value={item.value}>
          {item.label}
        </SelectItem>
      ))}
    </SelectGroup>
  </SelectContent>
</Select> */}

export interface UpsertRecipeProps {
  triggerContent?: string;
  recipe?: Recipe;
  openProp?: boolean;
  hideTrigger?: boolean;
  onOpenChange?: (open: boolean) => void;
  onAddRecipe?: (recipe: Recipe) => void;
}

export const UpsertRecipe = ({ triggerContent="add", recipe, openProp, hideTrigger = false, onOpenChange, onAddRecipe }: UpsertRecipeProps) => {

  const createRecipe = useMutation(api.recipes.create);
    const [addType, setAddType] = useState<string|null>(recipe?.source ?? sourceTypes[0].value);
    const [recipeName, setRecipeName] = useState<string>(recipe?.name ?? "");
    const [nutrientsDump, setNutrientsDump] = useState<string>(recipe?.nutrients ? JSON.stringify(recipe.nutrients) : "");
    const [manualNutrients, setManualNutrients] = useState<Record<ManualNutrient, string>>(() =>
      Object.fromEntries(manualNutrientFields.map((field) => [field, recipe?.nutrients?.[field] ?? ""])) as Record<ManualNutrient, string>
    );
    const [open, setOpen] = useState<boolean>(openProp ?? false);

    useEffect(() => {
      if (openProp !== undefined) setOpen(openProp);
    }, [openProp]);

    const calories = Number(manualNutrients.calories);
    const otherNutrientValues = manualNutrientFields
      .filter((field) => field !== "calories")
      .map((field) => manualNutrients[field])
      .filter((value) => value !== "")
      .map(Number);
    const manualNutrientsAreValid = manualNutrients.calories.trim() !== ""
      && Number.isFinite(calories)
      && calories > 0
      && otherNutrientValues.every((value) => Number.isFinite(value) && value < calories)
      && otherNutrientValues.reduce((total, value) => total + value, 0) < calories;

    const handleSubmit = async () => {
      const nutrients = addType === "manual"
        ? manualNutrients
        : parseSamsungNutrientsDump(nutrientsDump);
        const newRecipe: Recipe = {
            source: addType as Recipe["source"],
            id: recipeName.toLowerCase().replace(/\s+/g, '-'),
            name: recipeName,
            nutrients,
            createdAt: new Date().toISOString()
        };
        const recipeId = await createRecipe({
          name: newRecipe.name,
          nutrients: newRecipe.nutrients,
          source: newRecipe.source === "search" ? "manual" : newRecipe.source,
          createdAt: newRecipe.createdAt,
        });
        onAddRecipe?.({ ...newRecipe, id: recipeId });
        setOpen(false);
        onOpenChange?.(false);
    }

    return (
        <Drawer showSwipeHandle open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); onOpenChange?.(nextOpen); }}>
          {!hideTrigger && <DrawerTrigger render={<Button>{triggerContent}</Button>} />}
            <DrawerContent>
                <DrawerHeader>
                <DrawerTitle>creation type</DrawerTitle>
                {/* <DrawerDescription>This action cannot be undone.</DrawerDescription> */}
                </DrawerHeader>
                <div className="flex flex-col gap-6 p-4 m-auto">
                    <Select value={addType} onValueChange={(s: string | null) => setAddType(s)}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="select"/>
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                {sourceTypes.map((item) => (
                                    <SelectItem key={item.value} value={item.value}>
                                        {item.label}
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                    {(addType === "samsung" || addType === "manual") && <>
                        <Input placeholder="recipe name" value={recipeName} onChange={(e) => setRecipeName(e.target.value)} />
                      {addType === "samsung" ? (
                        <Textarea placeholder="nutrients dump" value={nutrientsDump} onChange={(e) => setNutrientsDump(e.target.value)} />
                      ) : (
                        <div className="flex flex-col gap-3">
                          {manualNutrientFields.map((field) => (
                            <Input
                              key={field}
                              type="number"
                              min="0"
                              placeholder={field}
                              value={manualNutrients[field]}
                              onChange={(e) => setManualNutrients((current) => ({ ...current, [field]: e.target.value }))}
                            />
                          ))}
                        </div>
                      )}
                        </>
                    }
                </div>
                <DrawerFooter>
                <Button onClick={handleSubmit} disabled={addType === "manual" && !manualNutrientsAreValid}>Submit</Button>
                <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}