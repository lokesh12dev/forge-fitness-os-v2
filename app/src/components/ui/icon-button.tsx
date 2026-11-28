"use client";

import type { ComponentProps, ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TOKENS } from "@/styles/tokens";
import { cn } from "@/lib/utils";

export interface IconButtonProps
  extends Omit<ComponentProps<"button">, "aria-label" | "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"> {
  "aria-label": string;
  variant?: "surface" | "ghost" | "accent";
  children: ReactNode;
}

const VARIANT_CLASSES = {
  surface: "bg-surface-raised text-fg hover:bg-surface",
  ghost: "bg-transparent text-fg-secondary hover:bg-surface-raised hover:text-fg",
  accent: "bg-accent-subtle text-accent-text hover:opacity-90",
} as const;

export function IconButton({
  variant = "surface",
  className,
  children,
  type = "button",
  disabled,
  ...props
}: IconButtonProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={prefersReduced || disabled ? undefined : { scale: 0.94 }}
      transition={TOKENS.motion.springs.snappy}
      className={cn(
        "inline-grid min-h-11 min-w-11 size-11 shrink-0 place-items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-45",
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}
