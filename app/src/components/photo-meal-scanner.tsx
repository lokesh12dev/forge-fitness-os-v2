"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, ListGroup, SegmentedControl, Sheet } from "@/components/ui";

export interface DetectedFoodItem {
  name: string;
  serving: string;
  confidence: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  box: { top: string; left: string; width: string; height: string };
}

interface PhotoMealScannerProps {
  open: boolean;
  onClose: () => void;
  onLogMeal?: (meal: {
    title: string;
    items: DetectedFoodItem[];
    totalCalories: number;
    totalProtein: number;
    totalCarbs: number;
    totalFat: number;
  }) => void;
}

const PRESET_MEALS = [
  {
    name: "Chicken & Rice",
    items: [
      {
        name: "Grilled Chicken Breast",
        serving: "200g",
        confidence: 98,
        calories: 330,
        protein: 62,
        carbs: 0,
        fat: 7,
        box: { top: "22%", left: "18%", width: "36%", height: "32%" },
      },
      {
        name: "Steamed White Rice",
        serving: "150g",
        confidence: 95,
        calories: 195,
        protein: 4,
        carbs: 43,
        fat: 0.5,
        box: { top: "34%", left: "56%", width: "30%", height: "35%" },
      },
      {
        name: "Steamed Broccoli",
        serving: "100g",
        confidence: 96,
        calories: 35,
        protein: 3,
        carbs: 7,
        fat: 0.4,
        box: { top: "58%", left: "24%", width: "26%", height: "26%" },
      },
    ],
  },
  {
    name: "Paneer Thali",
    items: [
      {
        name: "Low-Fat Paneer Bhurji",
        serving: "150g",
        confidence: 97,
        calories: 250,
        protein: 27,
        carbs: 6,
        fat: 12,
        box: { top: "28%", left: "22%", width: "32%", height: "30%" },
      },
      {
        name: "Whole Wheat Roti (2)",
        serving: "70g",
        confidence: 99,
        calories: 208,
        protein: 6.2,
        carbs: 42,
        fat: 1.8,
        box: { top: "40%", left: "58%", width: "30%", height: "30%" },
      },
      {
        name: "Moong Dal Tadka",
        serving: "150g",
        confidence: 94,
        calories: 145,
        protein: 9,
        carbs: 20,
        fat: 3.5,
        box: { top: "14%", left: "48%", width: "26%", height: "26%" },
      },
    ],
  },
];

const OIL_OPTIONS = [
  { value: "0", label: "0 tbsp" },
  { value: "0.5", label: "0.5 tbsp" },
  { value: "1", label: "1 tbsp" },
  { value: "2", label: "2 tbsp" },
] as const;

const KCAL_PER_TBSP_OIL = 120;
const FAT_G_PER_TBSP_OIL = 13.5;

export function PhotoMealScanner({ open, onClose, onLogMeal }: PhotoMealScannerProps) {
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(0);
  const [oilTbsp, setOilTbsp] = useState<number>(0);
  const [isScanning, setIsScanning] = useState(false);
  const [loggedSuccess, setLoggedSuccess] = useState(false);
  const [editableItems, setEditableItems] = useState<Array<DetectedFoodItem & { included: boolean }>>(
    () => PRESET_MEALS[0].items.map((it) => ({ ...it, included: true })),
  );

  const currentMeal = PRESET_MEALS[selectedPresetIndex];
  const activeItems = editableItems.filter((i) => i.included);
  const oilCalories = Math.round(oilTbsp * KCAL_PER_TBSP_OIL);
  const oilFat = Math.round(oilTbsp * FAT_G_PER_TBSP_OIL * 10) / 10;
  const totalCalories = Math.round(activeItems.reduce((a, b) => a + b.calories, 0) + oilCalories);
  const totalProtein = Math.round(activeItems.reduce((a, b) => a + b.protein, 0) * 10) / 10;
  const totalCarbs = Math.round(activeItems.reduce((a, b) => a + b.carbs, 0) * 10) / 10;
  const totalFat = Math.round((activeItems.reduce((a, b) => a + b.fat, 0) + oilFat) * 10) / 10;

  function runScan(idx: number) {
    setSelectedPresetIndex(idx);
    setOilTbsp(0);
    setIsScanning(true);
    setTimeout(() => {
      setEditableItems(PRESET_MEALS[idx].items.map((it) => ({ ...it, included: true })));
      setIsScanning(false);
    }, 350);
  }

  function updateItemValue(idx: number, field: "calories" | "protein" | "serving", val: string) {
    setEditableItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        if (field === "serving") return { ...item, serving: val };
        return { ...item, [field]: Math.max(0, Number(val) || 0) };
      }),
    );
  }

  function toggleItem(idx: number) {
    setEditableItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, included: !item.included } : item)),
    );
  }

  function handleLog() {
    if (activeItems.length === 0 || isScanning) return;
    const itemsToLog: DetectedFoodItem[] =
      oilTbsp > 0
        ? [
            ...activeItems,
            {
              name: "Cooking oil",
              serving: `${oilTbsp} tbsp`,
              confidence: 100,
              calories: oilCalories,
              protein: 0,
              carbs: 0,
              fat: oilFat,
              box: { top: "0%", left: "0%", width: "0%", height: "0%" },
            },
          ]
        : activeItems;
    if (onLogMeal) {
      onLogMeal({
        title: currentMeal.name,
        items: itemsToLog,
        totalCalories,
        totalProtein,
        totalCarbs,
        totalFat,
      });
    }
    setLoggedSuccess(true);
    setTimeout(() => {
      setLoggedSuccess(false);
      onClose();
    }, 450);
  }

  return (
    <Sheet open={open} onClose={onClose} title="Photo Meal">
      {!loggedSuccess ? (
        <div className="space-y-5">
          <SegmentedControl
            label="Sample plate"
            value={String(selectedPresetIndex)}
            onChange={(val) => runScan(Number(val))}
            options={PRESET_MEALS.map((p, idx) => ({
              value: String(idx),
              label: p.name,
            }))}
          />

          <div className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-[var(--radius-card)] bg-[var(--token-surface-raised)]">
            {isScanning ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="size-6 animate-spin text-[var(--token-accent)]" aria-hidden="true" />
                <span className="text-[13px] font-medium text-[var(--token-text-secondary)]">
                  Estimating portions...
                </span>
              </div>
            ) : (
              <>
                {editableItems
                  .filter((i) => i.included)
                  .map((item, idx) => (
                    <div
                      key={idx}
                      className="pointer-events-none absolute rounded-[var(--radius-sm)] border-2 border-[var(--token-accent)] bg-[var(--token-accent)]/10 transition-all"
                      style={{
                        top: item.box.top,
                        left: item.box.left,
                        width: item.box.width,
                        height: item.box.height,
                      }}
                    >
                      <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-[var(--token-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--token-text)]">
                        {item.name}
                      </span>
                    </div>
                  ))}
                <span className="absolute bottom-2 right-3 text-[12px] text-[var(--token-text-secondary)]">
                  {activeItems.length} items detected · AI estimate
                </span>
              </>
            )}
          </div>

          <div className="flex items-center justify-between text-[13px] text-[var(--token-text-secondary)]">
            <span>AI estimate</span>
            <span className="tabular-nums">
              Oil: {oilTbsp} tbsp (+{oilCalories} kcal)
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
            <div className="rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] p-2.5">
              <p className="text-[12px] text-[var(--token-text-secondary)]">Calories</p>
              <p className="mt-0.5 text-[17px] font-semibold text-[var(--token-text)]">
                {totalCalories}
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] p-2.5">
              <p className="text-[12px] text-[var(--token-text-secondary)]">Protein</p>
              <p className="mt-0.5 text-[17px] font-semibold text-[var(--token-accent)]">
                {Math.round(totalProtein)}g
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] p-2.5">
              <p className="text-[12px] text-[var(--token-text-secondary)]">Carbs</p>
              <p className="mt-0.5 text-[17px] font-semibold text-[var(--token-text)]">
                {Math.round(totalCarbs)}g
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] p-2.5">
              <p className="text-[12px] text-[var(--token-text-secondary)]">Fat</p>
              <p className="mt-0.5 text-[17px] font-semibold text-[var(--token-text)]">
                {Math.round(totalFat)}g
              </p>
            </div>
          </div>

          <ListGroup className="max-h-52 overflow-y-auto">
            {editableItems.map((item, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13px]",
                  !item.included && "opacity-45",
                )}
              >
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={item.included}
                    onChange={() => toggleItem(idx)}
                    className="size-4 accent-[var(--token-accent)]"
                  />
                  <span className="truncate font-medium text-[var(--token-text)]">
                    {item.name}
                  </span>
                </label>
                <div className="flex items-center gap-1.5 tabular-nums">
                  <input
                    type="text"
                    value={item.serving}
                    onChange={(e) => updateItemValue(idx, "serving", e.target.value)}
                    aria-label={`${item.name} serving`}
                    className="h-9 w-20 rounded-[var(--radius-sm)] bg-[var(--token-surface-raised)] px-2 text-[13px] text-[var(--token-text)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
                  />
                  <input
                    type="number"
                    min="0"
                    value={item.calories}
                    onChange={(e) => updateItemValue(idx, "calories", e.target.value)}
                    aria-label={`${item.name} calories`}
                    className="h-9 w-16 rounded-[var(--radius-sm)] bg-[var(--token-surface-raised)] px-2 text-right text-[13px] text-[var(--token-text)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
                  />
                  <span className="text-[12px] text-[var(--token-text-secondary)]">kcal</span>
                </div>
              </div>
            ))}
          </ListGroup>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[13px] text-[var(--token-text-secondary)]">
              <span>Cooking oil</span>
              <span className="tabular-nums">+{KCAL_PER_TBSP_OIL} kcal / tbsp</span>
            </div>
            <SegmentedControl
              label="Cooking oil"
              value={String(oilTbsp)}
              onChange={(val) => setOilTbsp(Number(val))}
              options={OIL_OPTIONS}
              className="w-full"
            />
          </div>

          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            disabled={activeItems.length === 0 || isScanning}
            onClick={handleLog}
          >
            <Check className="size-4" aria-hidden="true" />
            Add Meal ({totalCalories} kcal)
          </Button>
        </div>
      ) : (
        <div className="py-6 text-center space-y-2">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-[var(--token-success)]/15 text-[var(--token-success)]">
            <Check className="size-6" aria-hidden="true" />
          </div>
          <p className="text-[17px] font-semibold text-[var(--token-text)]">Added</p>
          <p className="text-[15px] text-[var(--token-text-secondary)] tabular-nums">
            {currentMeal.name} · {totalCalories} kcal · {Math.round(totalProtein)}g protein
          </p>
        </div>
      )}
    </Sheet>
  );
}
