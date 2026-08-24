import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Notebook } from "lucide-react";

import { UpsertRecipe } from "@/components/add-new-recipe/AddNewRecipe";
import { api } from "../../convex/_generated/api";
import { useQuery } from "convex/react";

const AddNewRecipeButton = () => {
    return <UpsertRecipe triggerContent="add new" />;
};

export const Meals = () => {
    const recipes = useQuery(api.recipes.get, {});
    if (recipes === undefined) {
        return null;
    }

    if (recipes.length === 0) {
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                    <Notebook />
                    </EmptyMedia>
                    <EmptyTitle>cookbook empty</EmptyTitle>
                    <EmptyDescription>no saved recipes</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                    <AddNewRecipeButton />
                </EmptyContent>
            </Empty>
        );
    } else {
        return (
            <div className="flex flex-col gap-4">
                {/* <AddNewRecipeButton onAddRecipe={handleAddRecipe} recipe={selectedRecipe} openProp={!!selectedRecipe} /> */}
                {
                    recipes.map((recipe) => (
                        <div key={recipe._id} className="flex flex-col gap-2 p-4 border rounded-md">
                            <div className="font-bold">{recipe.name}</div>
                            <div className="flex flex-col gap-1">
                                {Object.entries(recipe.nutrients).map(([nutrientKey, value]) => value  &&(
                                    <div key={nutrientKey} className="flex justify-between text-sm">
                                        <span>{nutrientKey.toLowerCase()}</span>
                                        <span>{value?.toLowerCase() ?? "-"}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))  
                }
            </div>
        )
    }
};