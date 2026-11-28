"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconButton } from "./icon-button";

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 500,
  step = 1,
  unit,
  label,
  className,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  label: string;
  className?: string;
}) {
  const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n * 100) / 100));

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-center gap-3 rounded-full bg-surface p-1.5",
        className,
      )}
    >
      <IconButton
        aria-label={`Decrease ${label}`}
        variant="surface"
        disabled={value <= min}
        onClick={() => onChange(clamp(value - step))}
      >
        <Minus className="size-4" aria-hidden="true" />
      </IconButton>

      <div className="min-w-18 px-2 text-center tabular-nums">
        <span className="text-[length:var(--font-heading-size)] font-semibold leading-none text-fg">
          {value}
        </span>
        {unit && (
          <span className="ml-1 text-[length:var(--font-caption-size)] text-fg-secondary">
            {unit}
          </span>
        )}
      </div>

      <IconButton
        aria-label={`Increase ${label}`}
        variant="accent"
        disabled={value >= max}
        onClick={() => onChange(clamp(value + step))}
      >
        <Plus className="size-4" aria-hidden="true" />
      </IconButton>
    </div>
  );
}
