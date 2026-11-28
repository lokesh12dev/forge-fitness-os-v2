"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TOKENS } from "@/styles/tokens";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  label: string;
  className?: string;
}) {
  const layoutGroupId = useId();
  const prefersReduced = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "inline-grid auto-cols-fr grid-flow-col rounded-full bg-surface-raised p-1",
        className,
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative z-10 min-h-11 rounded-full px-4 text-[length:var(--font-caption-size)] font-semibold transition-colors",
              selected ? "text-fg" : "text-fg-secondary hover:text-fg",
            )}
          >
            {selected && (
              <motion.span
                layoutId={`seg-${layoutGroupId}`}
                transition={prefersReduced ? { duration: 0 } : TOKENS.motion.springs.snappy}
                className="absolute inset-0 -z-10 rounded-full bg-surface shadow-[var(--shadow-floating)]"
              />
            )}
            <span className="relative whitespace-nowrap">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
