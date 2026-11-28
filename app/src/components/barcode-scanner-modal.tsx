"use client";

import { useState } from "react";
import { Camera, Check, Search } from "lucide-react";
import { resolveBarcode, type FoodItem } from "@/lib/food-db";
import { resolveFoodPhoto } from "@/lib/opennutri-core";
import { Button, Input, ListGroup, ListRow, Sheet } from "@/components/ui";

interface BarcodeScannerModalProps {
  onClose: () => void;
  onSelectFood: (food: FoodItem) => void;
}

const PRESET_BARCODES = [
  { code: "8901262010051", name: "Amul High Protein Lassi", tag: "15g P" },
  { code: "0748927028669", name: "ON Gold Standard Whey", tag: "24g P" },
  { code: "8906079850123", name: "Epigamia Greek Yogurt", tag: "6.5g P" },
  { code: "8901058852924", name: "Fortune Soya Chunks", tag: "26g P" },
];

export function BarcodeScannerModal({ onClose, onSelectFood }: BarcodeScannerModalProps) {
  const [barcodeInput, setBarcodeInput] = useState("");
  const [resolvedFood, setResolvedFood] = useState<FoodItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleScan(code: string) {
    const clean = code.trim();
    setBarcodeInput(clean);
    setError(null);
    if (!clean) {
      setResolvedFood(null);
      return;
    }
    const match = resolveBarcode(clean);
    if (match) {
      setResolvedFood(match);
    } else {
      setResolvedFood(null);
      setError(`No match for "${clean}".`);
    }
  }

  return (
    <Sheet open onClose={onClose} title="Scan Barcode">
      <div className="space-y-5">
        <div className="rounded-[var(--radius-card)] bg-[var(--token-surface-raised)] px-5 py-6 text-center">
          <Camera className="mx-auto size-8 text-[var(--token-accent)]" aria-hidden="true" />
          <p className="mt-2 text-[15px] font-medium text-[var(--token-text)]">
            Point camera at food barcode
          </p>
          <p className="mt-0.5 text-[13px] text-[var(--token-text-secondary)]">
            Instant EAN-13 and UPC lookup
          </p>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Input
              label="Barcode number"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="e.g. 8901262010051"
              inputMode="numeric"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleScan(barcodeInput);
              }}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => handleScan(barcodeInput)}
          >
            <Search className="size-4" aria-hidden="true" />
            Lookup
          </Button>
        </div>

        {error && (
          <p className="text-[13px] text-[var(--token-danger)]" role="alert">
            {error}
          </p>
        )}

        {resolvedFood && (
          <div className="rounded-[var(--radius-card)] bg-[var(--token-surface-raised)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={resolveFoodPhoto(resolvedFood.name, resolvedFood.category).imageUrl}
                  alt={resolvedFood.name}
                  className="size-12 shrink-0 rounded-xl bg-surface object-cover"
                />
                <div className="min-w-0">
                  <p className="text-[17px] font-semibold text-[var(--token-text)]">
                    {resolvedFood.name}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--token-text-secondary)] tabular-nums">
                    {resolvedFood.servingUnit} · {resolvedFood.calories} kcal
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[15px] font-semibold text-[var(--token-success)] tabular-nums">
                {resolvedFood.protein}g P
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-[13px] text-[var(--token-text-secondary)] tabular-nums">
              <span>
                {resolvedFood.carbs}g C · {resolvedFood.fat}g F
              </span>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => {
                  onSelectFood(resolvedFood);
                  onClose();
                }}
              >
                <Check className="size-4" aria-hidden="true" />
                Add
              </Button>
            </div>
          </div>
        )}

        <div>
          <p className="mb-2 text-[13px] font-medium text-[var(--token-text-secondary)]">
            Sample Barcodes
          </p>
          <ListGroup>
            {PRESET_BARCODES.map((preset) => (
              <ListRow
                key={preset.code}
                title={preset.name}
                subtitle={preset.code}
                trailing={
                  <span className="text-[13px] font-medium text-[var(--token-accent-text)] tabular-nums">
                    {preset.tag}
                  </span>
                }
                onClick={() => handleScan(preset.code)}
                chevron
              />
            ))}
          </ListGroup>
        </div>
      </div>
    </Sheet>
  );
}
