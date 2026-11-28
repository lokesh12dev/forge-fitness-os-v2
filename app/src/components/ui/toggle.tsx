"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TOKENS } from "@/styles/tokens";
import { cn } from "@/lib/utils";

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const prefersReduced = useReducedMotion();

  return (
    <div className={cn("flex min-h-11 items-center justify-between gap-4", className)}>
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block cursor-pointer text-[length:var(--font-body-size)] font-normal leading-[var(--font-body-leading)] text-fg"
        >
          {label}
        </label>
        {description && (
          <p className="text-[length:var(--font-caption-size)] leading-[var(--font-caption-leading)] text-fg-secondary">
            {description}
          </p>
        )}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex min-h-11 min-w-13 shrink-0 items-center justify-center rounded-full p-1 transition-opacity disabled:cursor-not-allowed disabled:opacity-45",
        )}
      >
        <span
          className={cn(
            "relative flex h-8 w-13 items-center rounded-full p-0.5 transition-colors",
            checked ? "bg-accent-fill" : "bg-surface-raised",
          )}
        >
          <motion.span
            layout
            transition={prefersReduced ? { duration: 0 } : TOKENS.motion.springs.snappy}
            className={cn(
              "size-7 rounded-full bg-surface shadow-[var(--shadow-floating)]",
              checked ? "ml-auto" : "mr-auto",
            )}
          />
        </span>
      </button>
    </div>
  );
}
