"use client";

import Link from "next/link";
import { useId, useState, useTransition, type FormEvent } from "react";
import { Button, Input, ListGroup, ListRow } from "@/components/ui";
import { FOOD_DATABASE } from "@/lib/food-db";
import { mealKinds, prepareMealEstimate } from "@/lib/meal-estimate";
import { logAnalyzedMeal } from "@/app/app/nutrition/analyze/actions";

const foods = FOOD_DATABASE.slice().sort((first, second) => first.name.localeCompare(second.name));
type Ingredient = { key: string; foodId: string; grams: number };

export function MealAnalyzer() {
  const labelId = useId();
  const [foodId, setFoodId] = useState("");
  const [grams, setGrams] = useState("");
  const [meal, setMeal] = useState<(typeof mealKinds)[number]>("lunch");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [requestId, setRequestId] = useState("");
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();
  const estimates = ingredients.map((ingredient) => ({
    key: ingredient.key,
    source: foods.find((item) => item.id === ingredient.foodId)?.dataSource ?? "FORGE catalog",
    estimate: prepareMealEstimate({ ...ingredient, meal }),
  }));
  const totals = estimates.reduce(({ calories, protein, carbs, fat }, { estimate }) => ({
    calories: calories + (estimate?.calories ?? 0), protein: protein + (estimate?.protein ?? 0),
    carbs: carbs + (estimate?.carbs ?? 0), fat: fat + (estimate?.fat ?? 0),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  function add(event: FormEvent) {
    event.preventDefault();
    const weight = Number(grams);
    if (ingredients.length >= 30 || !Number.isInteger(weight) || weight < 1 || weight > 2000 ||
        !foods.some((item) => item.id === foodId)) return;
    setIngredients((items) => [...items, { key: crypto.randomUUID(), foodId, grams: weight }]);
    setRequestId(crypto.randomUUID());
    setStatus("");
  }

  function log() {
    startTransition(async () => {
      try {
        if (!await logAnalyzedMeal({ requestId, meal, ingredients })) throw new Error("Invalid meal");
        setIngredients([]);
        setStatus("Meal logged.");
      } catch {
        setStatus("Could not save the meal. Try again.");
      }
    });
  }

  return (
    <section className="mx-auto max-w-xl space-y-5">
      <Link href="/app/nutrition" className="inline-flex min-h-11 items-center text-accent-text">Eat</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Meal analysis</h1>
      <form onSubmit={add} className="space-y-3">
        <label htmlFor={labelId} className="block">Ingredient</label>
        <select id={labelId} value={foodId} required onChange={(event) => {
          const selected = foods.find((item) => item.id === event.target.value);
          setFoodId(event.target.value);
          setGrams(selected ? String(Math.round(selected.servingGrams)) : "");
        }} className="w-full min-h-12 rounded-[var(--radius-card)] bg-surface-raised px-3">
          <option value="">Choose a food</option>
          {foods.map((food) => <option key={food.id} value={food.id}>{food.name}</option>)}
        </select>
        <Input label="Amount (g)" value={grams} type="number" min={1} max={2000} required onChange={(event) => setGrams(event.target.value)} />
        <Button type="submit" variant="secondary" disabled={pending || ingredients.length >= 30}>Add ingredient</Button>
      </form>
      {estimates.length > 0 && <>
        <ListGroup>{estimates.map(({ key, estimate, source }) => estimate && (
          <ListRow key={key} title={estimate.name} subtitle={`${estimate.grams} g · ${estimate.calories} kcal · ${source}`}
            trailing={<Button variant="ghost" aria-label={"Remove " + estimate.name} disabled={pending}
              onClick={() => { setIngredients((items) => items.filter((item) => item.key !== key)); setRequestId(crypto.randomUUID()); }}>Remove</Button>} />
        ))}</ListGroup>
        <p role="status">
          Estimated total · {totals.calories} kcal · {totals.protein.toFixed(1)} g protein · {totals.carbs.toFixed(1)} g carbs · {totals.fat.toFixed(1)} g fat
        </p>
        <label className="block">
          Meal
          <select className="block w-full min-h-12 rounded-[var(--radius-card)] bg-surface-raised px-3"
            value={meal} disabled={pending} onChange={(event) => { setMeal(event.target.value as typeof meal); setRequestId(crypto.randomUUID()); }}>
            {mealKinds.map((kind) => <option key={kind}>{kind}</option>)}
          </select>
        </label>
        <Button onClick={log} loading={pending}>Log meal</Button>
      </>}
      <p role="status">{status}</p>
    </section>
  );
}
