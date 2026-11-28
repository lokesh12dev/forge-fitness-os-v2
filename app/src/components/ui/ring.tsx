"use client";

import { motion, useReducedMotion } from "motion/react";
import { TOKENS } from "@/styles/tokens";
import { cn } from "@/lib/utils";

export type RingTone = "accent" | "success" | "danger" | "warning";

const STROKE_CLASSES: Record<RingTone, string> = {
  accent: "stroke-accent",
  success: "stroke-success",
  danger: "stroke-danger",
  warning: "stroke-warning",
};

export function Ring({
  value,
  max,
  label,
  centerValue,
  centerUnit,
  size = 112,
  strokeWidth = 10,
  tone = "accent",
  className,
}: {
  value: number;
  max: number;
  label: string;
  centerValue?: string | number;
  centerUnit?: string;
  size?: number;
  strokeWidth?: number;
  tone?: RingTone;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const safeMax = Math.max(1, max);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.round(value)}
      className={cn("inline-flex flex-col items-center gap-2", className)}
    >
      <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-surface-raised"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={prefersReduced ? { strokeDashoffset: dashOffset } : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={prefersReduced ? { duration: 0 } : TOKENS.motion.springs.gentle}
            className={STROKE_CLASSES[tone]}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">
          <span className="text-[length:var(--font-heading-size)] font-semibold leading-none text-fg">
            {centerValue ?? Math.round(value)}
          </span>
          {centerUnit && (
            <span className="mt-1 text-[length:var(--font-caption-size)] leading-none text-fg-secondary">
              {centerUnit}
            </span>
          )}
        </div>
      </div>
      <span className="text-[length:var(--font-caption-size)] font-semibold text-fg-secondary">
        {label}
      </span>
    </div>
  );
}
