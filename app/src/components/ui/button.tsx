"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Loader2 } from "lucide-react";
import { TOKENS } from "@/styles/tokens";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-fill text-accent-on-fill hover:bg-accent-pressed active:bg-accent-pressed",
  secondary:
    "bg-surface-raised text-fg hover:bg-surface active:bg-surface",
  ghost:
    "bg-transparent text-accent-text hover:bg-accent-subtle active:bg-accent-subtle",
  danger:
    "bg-danger-subtle text-danger hover:opacity-90",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-11 px-5 text-[length:var(--font-body-size)] leading-tight",
  lg: "min-h-13 px-6 text-[length:var(--font-body-size)] leading-tight",
};

export interface ButtonProps extends Omit<ComponentProps<"button">, "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const prefersReduced = useReducedMotion();
  const isDisabled = Boolean(disabled || loading);

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileTap={prefersReduced || isDisabled ? undefined : { scale: 0.97 }}
      transition={TOKENS.motion.springs.snappy}
      className={cn(
        "inline-flex min-w-11 select-none items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </motion.button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}) {
  return (
    <Link
      className={cn(
        "inline-flex min-w-11 select-none items-center justify-center gap-2 rounded-full font-semibold transition-transform active:scale-[0.98]",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {children}
    </Link>
  );
}
