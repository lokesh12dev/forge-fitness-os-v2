"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Droplets, Plus, ScanLine, Search, Trash2, Utensils } from "lucide-react";
import {
  Button,
  EmptyState,
  IconButton,
  Input,
  ListGroup,
  ListRow,
  Ring,
  SegmentedControl,
  Sheet,
  Toast,
} from "@/components/ui";
import { addWater, deleteFood, logFood, updateTargets } from "@/app/actions";
import { BarcodeScannerModal } from "@/components/barcode-scanner-modal";
import { PhotoMealScanner } from "@/components/photo-meal-scanner";
import { FOOD_DATABASE, type FoodItem } from "@/lib/food-db";
import { hitRemainingProtein } from "@/lib/nutrition-engine";
import { ONT_CORE_FOODS, resolveFoodPhoto } from "@/lib/opennutri-core";
import type { NutritionLogEntry } from "./nutrition/nutrition-helpers";

export type NutritionLogView = NutritionLogEntry;

type EatTab = "today" | "add" | "plan";
type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";
type DietFilter = "all" | "veg" | "egg" | "nonveg";

type SearchFood = {
  id: string;
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  regionLabel: string;
  sourceLabel: string;
  diet: "veg" | "egg" | "nonveg";
  imageUrl: string;
};

function FoodThumb({ src, alt, size = "md" }: { src: string; alt: string; size?: "md" | "lg" }) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      width={size === "lg" ? 56 : 44}
      height={size === "lg" ? 56 : 44}
      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
      className={
        size === "lg"
          ? "size-14 shrink-0 rounded-[var(--radius-card)] bg-surface-raised object-cover"
          : "size-11 shrink-0 rounded-xl bg-surface-raised object-cover"
      }
    />
  );
}

type Props = {
  firstName: string;
  dateLabel: string;
  todayKey: string;
  targets: { calories: number; protein: number; carbs: number; fat: number; waterMl: number };
  totals: { calories: number; protein: number; carbs: number; fat: number };
  logs: NutritionLogEntry[];
  allLogs: NutritionLogEntry[];
  waterMl: number;
  waterByDate: Record<string, number>;
  burned: number;
  burnedByDate: Record<string, number>;
  streak: number;
  week: Array<{ key: string; label: string; calories: number; protein: number; carbs: number; fat: number }>;
  dailyHistory: Array<{
    key: string;
    label: string;
    shortDate: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    waterMl: number;
    burned: number;
  }>;
  weightHistory: Array<{ date: string; weightKg: number }>;
  userProfile?: { weightKg: number; heightCm: number; sex: "male" | "female"; age: number };
};

export function NutritionClient(props: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<EatTab>("today");
  const [mealSlot, setMealSlot] = useState<MealSlot>("lunch");
  const [dietFilter, setDietFilter] = useState<DietFilter>("all");
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<string | null>(null);

  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [selectedFood, setSelectedFood] = useState<SearchFood | null>(null);
  const [servings, setServings] = useState(1);

  const [customName, setCustomName] = useState("");
  const [customCal, setCustomCal] = useState("250");
  const [customProtein, setCustomProtein] = useState("20");
  const [customCarbs, setCustomCarbs] = useState("20");
  const [customFat, setCustomFat] = useState("8");

  const [targetCal, setTargetCal] = useState(String(props.targets.calories));
  const [targetProtein, setTargetProtein] = useState(String(props.targets.protein));
  const [targetCarbs, setTargetCarbs] = useState(String(props.targets.carbs));
  const [targetFat, setTargetFat] = useState(String(props.targets.fat));
  const [targetWater, setTargetWater] = useState(String(props.targets.waterMl));

  const searchableFoods = useMemo<SearchFood[]>(() => {
    const seen = new Set<string>();
    const ifctFoods: SearchFood[] = FOOD_DATABASE.map((f) => {
      seen.add(f.name.toLowerCase());
      const isEgg = f.name.toLowerCase().includes("egg") || f.name.toLowerCase().includes("omelette");
      const diet: SearchFood["diet"] = f.isVegetarian ? "veg" : isEgg ? "egg" : "nonveg";
      return {
        id: f.id,
        name: f.name,
        serving: f.servingUnit,
        calories: f.calories,
        protein: f.protein,
        carbs: f.carbs,
        fat: f.fat,
        regionLabel: f.region === "global" ? "Global" : "IFCT Indian",
        sourceLabel: f.dataSource ?? "IFCT-2017",
        diet,
        imageUrl: resolveFoodPhoto(f.name, f.category).imageUrl,
      };
    });
    const extraFoods: SearchFood[] = ONT_CORE_FOODS.filter(
      (f) => !seen.has(f.name.toLowerCase()),
    ).map((f) => {
      const low = f.name.toLowerCase();
      const diet: SearchFood["diet"] =
        low.includes("chicken") || low.includes("salmon") || low.includes("fish")
          ? "nonveg"
          : low.includes("egg")
            ? "egg"
            : "veg";
      return {
        id: `ont-${f.id}`,
        name: f.name,
        serving: f.defaultServingLabel,
        calories: f.per100g.kcal,
        protein: f.per100g.protein,
        carbs: f.per100g.carbs,
        fat: f.per100g.fat,
        regionLabel: f.source,
        sourceLabel: f.source,
        diet,
        imageUrl: f.imageUrl || resolveFoodPhoto(f.name).imageUrl,
      };
    });
    return [...ifctFoods, ...extraFoods];
  }, []);

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return searchableFoods.filter((f) => {
      if (dietFilter !== "all" && f.diet !== dietFilter) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.regionLabel.toLowerCase().includes(q) ||
        f.sourceLabel.toLowerCase().includes(q)
      );
    });
  }, [searchableFoods, query, dietFilter]);

  const mealGroups = useMemo(() => {
    const order: Array<{ key: MealSlot; label: string }> = [
      { key: "breakfast", label: "Breakfast" },
      { key: "lunch", label: "Lunch" },
      { key: "dinner", label: "Dinner" },
      { key: "snack", label: "Snacks" },
    ];
    return order
      .map((g) => ({
        ...g,
        items: props.logs.filter((l) => {
          const slot = (l.meal || "snack").toLowerCase();
          if (g.key === "snack") {
            return slot !== "breakfast" && slot !== "lunch" && slot !== "dinner";
          }
          return slot === g.key;
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [props.logs]);

  const remainingProtein = Math.max(0, Math.round(props.targets.protein - props.totals.protein));
  const remainingCalories = Math.max(0, Math.round(props.targets.calories - props.totals.calories));

  const suggestions = useMemo(
    () => hitRemainingProtein(remainingProtein, remainingCalories, { maxResults: 5 }),
    [remainingProtein, remainingCalories],
  );

  function submitFood(input: {
    name: string;
    serving: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    meal?: string;
    source?: string;
  }) {
    const fd = new FormData();
    fd.set("name", input.name);
    fd.set("serving", input.serving);
    fd.set("calories", String(Math.round(input.calories)));
    fd.set("protein", String(Math.round(input.protein * 10) / 10));
    fd.set("carbs", String(Math.round(input.carbs * 10) / 10));
    fd.set("fat", String(Math.round(input.fat * 10) / 10));
    fd.set("meal", input.meal ?? mealSlot);
    fd.set("source", input.source ?? "manual");
    fd.set("date", props.todayKey);

    startTransition(async () => {
      await logFood(fd);
      setToast(`Added ${input.name}`);
      router.refresh();
    });
  }

  function handleBarcodeSelect(food: FoodItem) {
    setBarcodeOpen(false);
    submitFood({
      name: food.name,
      serving: food.servingUnit,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      source: "barcode",
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 pt-2">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
          Eat
        </h1>

        <SegmentedControl
          label="Nutrition view"
          value={tab}
          onChange={setTab}
          options={[
            { value: "today", label: "Today" },
            { value: "add", label: "Add" },
            { value: "plan", label: "Plan" },
          ]}
        />
      </header>

      {/* TODAY TAB */}
      {tab === "today" && (
        <div className="space-y-8">
          <section className="rounded-[var(--radius-card)] bg-surface p-6 space-y-6">
            <div className="flex items-center justify-around">
              <Ring
                value={props.totals.calories}
                max={props.targets.calories}
                label="Calories"
                centerValue={Math.round(props.totals.calories).toLocaleString("en-IN")}
                centerUnit={`/${props.targets.calories.toLocaleString("en-IN")}`}
                tone="accent"
                size={120}
              />
              <Ring
                value={props.totals.protein}
                max={props.targets.protein}
                label="Protein"
                centerValue={`${Math.round(props.totals.protein)}g`}
                centerUnit={`/${props.targets.protein}g`}
                tone="accent"
                size={120}
              />
            </div>

            <Button variant="primary" size="lg" fullWidth onClick={() => setTab("add")}>
              <Plus className="size-4" aria-hidden="true" />
              <span>Add</span>
            </Button>
          </section>

          {props.logs.length > 0 ? (
            <div className="space-y-6">
              {mealGroups.map((group) => (
                <ListGroup key={group.key} title={group.label}>
                  {group.items.map((entry) => (
                    <ListRow
                      key={entry.id}
                      leading={<FoodThumb src={resolveFoodPhoto(entry.name).imageUrl} alt={entry.name} />}
                      title={entry.name}
                      subtitle={`${Math.round(entry.calories)} kcal · ${Math.round(entry.protein)}g P · ${entry.source || "logged"}`}
                      trailing={
                        <IconButton
                          aria-label={`Remove ${entry.name}`}
                          variant="ghost"
                          disabled={pending}
                          onClick={() => {
                            const fd = new FormData();
                            fd.set("id", entry.id);
                            startTransition(async () => {
                              await deleteFood(fd);
                              setToast("Removed");
                              router.refresh();
                            });
                          }}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </IconButton>
                      }
                    />
                  ))}
                </ListGroup>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Utensils className="size-5" aria-hidden="true" />}
              title="No meals today"
              line="Log Indian staples or custom meals."
              actionLabel="Add"
              onAction={() => setTab("add")}
            />
          )}

          <ListGroup title="Macros &amp; Water">
            <ListRow
              title="Carbs"
              trailing={`${Math.round(props.totals.carbs)} / ${props.targets.carbs} g`}
            />
            <ListRow
              title="Fat"
              trailing={`${Math.round(props.totals.fat)} / ${props.targets.fat} g`}
            />
            <ListRow
              title="Water"
              subtitle={`${props.waterMl.toLocaleString("en-IN")} / ${props.targets.waterMl.toLocaleString("en-IN")} ml`}
              leading={<Droplets className="size-5 text-accent-text" aria-hidden="true" />}
              trailing={
                <Button
                  variant="secondary"
                  disabled={pending}
                  onClick={() => {
                    startTransition(async () => {
                      await addWater(250, props.todayKey);
                      setToast("+250 ml");
                      router.refresh();
                    });
                  }}
                >
                  +250 ml
                </Button>
              }
            />
          </ListGroup>
        </div>
      )}

      {/* ADD TAB */}
      {tab === "add" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              label="Meal slot"
              value={mealSlot}
              onChange={setMealSlot}
              options={[
                { value: "breakfast", label: "Breakfast" },
                { value: "lunch", label: "Lunch" },
                { value: "dinner", label: "Dinner" },
                { value: "snack", label: "Snack" },
              ]}
            />
            <SegmentedControl
              label="Diet filter"
              value={dietFilter}
              onChange={setDietFilter}
              options={[
                { value: "all", label: "All" },
                { value: "veg", label: "Veg" },
                { value: "egg", label: "Egg" },
                { value: "nonveg", label: "Non-Veg" },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-56">
              <Input
                placeholder="Search Dal, Paneer, Whey, Oats"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                trailing={<Search className="size-4" aria-hidden="true" />}
              />
            </div>
            <IconButton aria-label="Scan barcode" variant="surface" onClick={() => setBarcodeOpen(true)}>
              <ScanLine className="size-5" aria-hidden="true" />
            </IconButton>
            <IconButton aria-label="Photo meal scan" variant="surface" onClick={() => setPhotoOpen(true)}>
              <Camera className="size-5" aria-hidden="true" />
            </IconButton>
            <Button variant="secondary" onClick={() => setCustomOpen(true)}>
              Custom
            </Button>
          </div>

          <ListGroup title={`Foods (${filteredFoods.length})`}>
            {filteredFoods.map((food) => (
              <ListRow
                key={food.id}
                leading={<FoodThumb src={food.imageUrl} alt={food.name} />}
                title={food.name}
                subtitle={`${food.serving} · ${Math.round(food.calories)} kcal · ${food.protein}g P · ${food.sourceLabel}`}
                trailing={<Plus className="size-5 text-accent-text" aria-hidden="true" />}
                onClick={() => {
                  setSelectedFood(food);
                  setServings(1);
                }}
              />
            ))}
          </ListGroup>
        </div>
      )}

      {/* PLAN TAB */}
      {tab === "plan" && (
        <div className="space-y-8">
          <section className="rounded-[var(--radius-card)] bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-[length:var(--font-heading-size)] font-semibold text-fg">
                  Protein Gap
                </h2>
                <p className="mt-1 text-[length:var(--font-body-size)] text-fg-secondary tabular-nums">
                  {remainingProtein > 0 ? `${remainingProtein}g left today` : "Protein goal hit"}
                </p>
              </div>
              <Button variant="secondary" onClick={() => setTargetsOpen(true)}>
                Targets
              </Button>
            </div>

            {suggestions.length > 0 && (
              <ListGroup>
                {suggestions.map((sug) => (
                  <ListRow
                    key={sug.id}
                    leading={<FoodThumb src={resolveFoodPhoto(sug.foodName).imageUrl} alt={sug.title} />}
                    title={sug.title}
                    subtitle={`${sug.serving} · +${sug.proteinGrams}g P · ${sug.calories} kcal`}
                    trailing={
                      <Button
                        variant="ghost"
                        disabled={pending}
                        onClick={() => {
                          submitFood({
                            name: sug.title,
                            serving: sug.serving,
                            calories: sug.calories,
                            protein: sug.proteinGrams,
                            carbs: sug.carbs,
                            fat: sug.fat,
                          });
                        }}
                      >
                        Add
                      </Button>
                    }
                  />
                ))}
              </ListGroup>
            )}
          </section>

          <ListGroup title="Daily Targets">
            <ListRow title="Calories" trailing={`${props.targets.calories.toLocaleString()} kcal`} />
            <ListRow title="Protein" trailing={`${props.targets.protein} g`} />
            <ListRow title="Carbs" trailing={`${props.targets.carbs} g`} />
            <ListRow title="Fat" trailing={`${props.targets.fat} g`} />
            <ListRow title="Water" trailing={`${props.targets.waterMl.toLocaleString()} ml`} />
          </ListGroup>
        </div>
      )}

      {/* Confirm Food Portion Sheet */}
      <Sheet
        open={Boolean(selectedFood)}
        onClose={() => setSelectedFood(null)}
        title={selectedFood?.name ?? "Add Food"}
      >
        {selectedFood && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <FoodThumb src={selectedFood.imageUrl} alt={selectedFood.name} size="lg" />
                <div className="min-w-0">
                  <p className="text-[length:var(--font-body-size)] text-fg-secondary">
                    {selectedFood.serving}
                  </p>
                  <p className="text-[length:var(--font-caption-size)] text-fg-secondary">
                    {selectedFood.sourceLabel}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {[0.5, 1, 1.5, 2].map((mult) => (
                  <Button
                    key={mult}
                    variant={servings === mult ? "primary" : "secondary"}
                    onClick={() => setServings(mult)}
                  >
                    {mult}×
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-[var(--radius-card)] bg-surface-raised p-4 text-center tabular-nums">
              <div>
                <p className="text-[length:var(--font-caption-size)] text-fg-secondary">Calories</p>
                <p className="text-[length:var(--font-heading-size)] font-semibold text-fg">
                  {Math.round(selectedFood.calories * servings)}
                </p>
              </div>
              <div>
                <p className="text-[length:var(--font-caption-size)] text-fg-secondary">Protein</p>
                <p className="text-[length:var(--font-heading-size)] font-semibold text-accent-text">
                  {Math.round(selectedFood.protein * servings * 10) / 10}g
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={pending}
              onClick={() => {
                submitFood({
                  name: selectedFood.name,
                  serving: servings === 1 ? selectedFood.serving : `${servings}× ${selectedFood.serving}`,
                  calories: selectedFood.calories * servings,
                  protein: selectedFood.protein * servings,
                  carbs: selectedFood.carbs * servings,
                  fat: selectedFood.fat * servings,
                });
                setSelectedFood(null);
                setTab("today");
              }}
            >
              Add
            </Button>
          </div>
        )}
      </Sheet>

      {/* Custom Food Sheet */}
      <Sheet open={customOpen} onClose={() => setCustomOpen(false)} title="Custom Food">
        <div className="space-y-4">
          <Input label="Name" value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Paneer wrap" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Calories" type="number" value={customCal} onChange={(e) => setCustomCal(e.target.value)} />
            <Input label="Protein (g)" type="number" value={customProtein} onChange={(e) => setCustomProtein(e.target.value)} />
            <Input label="Carbs (g)" type="number" value={customCarbs} onChange={(e) => setCustomCarbs(e.target.value)} />
            <Input label="Fat (g)" type="number" value={customFat} onChange={(e) => setCustomFat(e.target.value)} />
          </div>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={!customName.trim() || pending}
            onClick={() => {
              submitFood({
                name: customName.trim(),
                serving: "1 serving",
                calories: Number(customCal) || 0,
                protein: Number(customProtein) || 0,
                carbs: Number(customCarbs) || 0,
                fat: Number(customFat) || 0,
              });
              setCustomOpen(false);
              setCustomName("");
              setTab("today");
            }}
          >
            Add
          </Button>
        </div>
      </Sheet>

      {/* Targets Sheet */}
      <Sheet open={targetsOpen} onClose={() => setTargetsOpen(false)} title="Daily Targets">
        <div className="space-y-4">
          <Input label="Calories" type="number" value={targetCal} onChange={(e) => setTargetCal(e.target.value)} />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Protein (g)" type="number" value={targetProtein} onChange={(e) => setTargetProtein(e.target.value)} />
            <Input label="Carbs (g)" type="number" value={targetCarbs} onChange={(e) => setTargetCarbs(e.target.value)} />
            <Input label="Fat (g)" type="number" value={targetFat} onChange={(e) => setTargetFat(e.target.value)} />
          </div>
          <Input label="Water (ml)" type="number" value={targetWater} onChange={(e) => setTargetWater(e.target.value)} />
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={pending}
            onClick={() => {
              const fd = new FormData();
              fd.set("calories", targetCal);
              fd.set("protein", targetProtein);
              fd.set("carbs", targetCarbs);
              fd.set("fat", targetFat);
              fd.set("waterMl", targetWater);
              startTransition(async () => {
                await updateTargets(fd);
                setTargetsOpen(false);
                setToast("Targets saved");
                router.refresh();
              });
            }}
          >
            Save
          </Button>
        </div>
      </Sheet>

      {barcodeOpen && (
        <BarcodeScannerModal
          onClose={() => setBarcodeOpen(false)}
          onSelectFood={handleBarcodeSelect}
        />
      )}

      <PhotoMealScanner
        open={photoOpen}
        onClose={() => setPhotoOpen(false)}
        onLogMeal={(meal) => {
          setPhotoOpen(false);
          submitFood({
            name: meal.title,
            serving: "1 meal",
            calories: meal.totalCalories,
            protein: meal.totalProtein,
            carbs: meal.totalCarbs,
            fat: meal.totalFat,
            source: "photo",
          });
          setTab("today");
        }}
      />

      <Toast message={toast} tone="success" onDismiss={() => setToast(null)} />
    </div>
  );
}
