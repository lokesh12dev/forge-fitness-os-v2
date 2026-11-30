"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { dateKeyInTimeZone } from "@/lib/date";
import { mealKinds, prepareMealEstimate } from "@/lib/meal-estimate";

export async function logAnalyzedMeal(input: unknown) {
  const user = await requireUser();
  const result = z.object({
    requestId: z.uuid(),
    meal: z.enum(mealKinds),
    ingredients: z.array(z.object({ foodId: z.string().max(100), grams: z.number().int().min(1).max(2000) })).min(1).max(30),
  }).safeParse(input);
  if (!result.success) return false;
  const { requestId, meal, ingredients } = result.data;
  const estimates = ingredients.map((ingredient) => prepareMealEstimate({ ...ingredient, meal }));
  const entries = estimates.flatMap((estimate, index) => estimate ? [{
    id: `analyzed-${user.id}-${requestId}-${index}`,
    userId: user.id, date: dateKeyInTimeZone(new Date(), user.timezone), meal,
    name: estimate.name, serving: estimate.grams + " g", calories: estimate.calories,
    protein: estimate.protein, carbs: estimate.carbs, fat: estimate.fat,
    source: "catalog", createdAt: new Date(),
  }] : []);
  if (entries.length !== ingredients.length) return false;
  await db.insert(schema.nutritionLogs).values(entries).onConflictDoNothing();
  revalidatePath("/app/nutrition");
  revalidatePath("/app");
  return true;
}
