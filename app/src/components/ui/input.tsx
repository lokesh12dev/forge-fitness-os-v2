"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends Omit<ComponentProps<"input">, "size"> {
  label?: string;
  hint?: string;
  error?: string;
  trailing?: ReactNode;
}

export function Input({
  label,
  hint,
  error,
  trailing,
  id: providedId,
  className,
  ...props
}: InputProps) {
  const autoId = useId();
  const id = providedId ?? autoId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-[length:var(--font-caption-size)] font-semibold leading-[var(--font-caption-leading)] text-fg-secondary"
        >
          {label}
        </label>
      )}
      <div
        className={cn(
          "flex min-h-12 items-center gap-2 rounded-[var(--radius-card)] bg-surface-raised px-4 transition-shadow focus-within:ring-2",
          error ? "ring-2 ring-danger focus-within:ring-danger" : "focus-within:ring-accent",
        )}
      >
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={cn(
            "min-h-11 w-full bg-transparent text-[length:var(--font-body-size)] leading-[var(--font-body-leading)] text-fg placeholder:text-fg-tertiary focus:outline-none",
            className,
          )}
          {...props}
        />
        {trailing && <span className="shrink-0 text-fg-secondary">{trailing}</span>}
      </div>
      {error ? (
        <p id={errorId} className="text-[length:var(--font-caption-size)] leading-[var(--font-caption-leading)] text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-[length:var(--font-caption-size)] leading-[var(--font-caption-leading)] text-fg-secondary">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
