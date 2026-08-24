import { NUTRIENT_KEYS, type Nutrients } from "../../shared/nutrients";
export type { Nutrients } from "../../shared/nutrients";

export const VALID_NUTRIENT_KEYS = NUTRIENT_KEYS;

export const parseSamsungNutrientsDump = (dump: string) => {
    const lines = dump.trim().split("\n");
    const nutrients: Nutrients = {} as Nutrients;

    for (let i = 0; i < lines.length; i += 3) {
        const name = lines[i]?.trim();
        const amount = lines[i + 1]?.trim();
        // const percentage = lines[i + 2]?.trim();

        if (name && amount) {
            const nutrientKey = name.toLowerCase() as typeof VALID_NUTRIENT_KEYS[number];

            if (
                VALID_NUTRIENT_KEYS.includes(nutrientKey)
            ) {
                nutrients[nutrientKey] = amount;
            }
        }
    }

    return nutrients;
};