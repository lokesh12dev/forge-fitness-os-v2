import { z } from "zod";
import { FOOD_DATABASE } from "@/lib/food-db";

export const mealKinds = ["breakfast", "lunch", "dinner", "snack"] as const;

export const mealEstimateInput = z.object({
  foodId: z.string().min(1).max(80),
  grams: z.number().int().min(1).max(2000),
  meal: z.enum(mealKinds),
});

export const storedMealEstimate = z.object({
  name: z.string(),
  grams: z.number(),
  meal: z.enum(mealKinds),
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
});

export type MealEstimate = z.infer<typeof storedMealEstimate>;

export function prepareMealEstimate(input: z.infer<typeof mealEstimateInput>): MealEstimate | null {
  const food = FOOD_DATABASE.find(({ id }) => id === input.foodId);
  if (!food || food.servingGrams <= 0) return null;
  const ratio = input.grams / food.servingGrams;
  const grams = (value: number) => Math.round(value * ratio * 10) / 10;
  return {
    name: food.name,
    grams: input.grams,
    meal: input.meal,
    calories: Math.round(food.calories * ratio),
    protein: grams(food.protein),
    carbs: grams(food.carbs),
    fat: grams(food.fat),
  };
}
