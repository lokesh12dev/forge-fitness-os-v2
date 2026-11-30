import { describe, expect, it } from "vitest";
import { prepareMealEstimate } from "@/lib/meal-estimate";

describe("coach meal estimate", () => {
  it("scales the food's recorded serving with deterministic rounding", () => {
    expect(prepareMealEstimate({ foodId: "dal_tadka", grams: 75, meal: "lunch" })).toEqual({
      name: "Yellow Dal Tadka", grams: 75, meal: "lunch", calories: 74, protein: 4.3, carbs: 10.1, fat: 1.9,
    });
  });

  it("rejects an unknown food", () => {
    expect(prepareMealEstimate({ foodId: "unknown", grams: 150, meal: "dinner" })).toBeNull();
  });
});
