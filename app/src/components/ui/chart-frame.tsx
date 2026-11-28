import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ChartFrame({
  title,
  value,
  unit,
  delta,
  deltaTone = "neutral",
  children,
  empty,
  className,
}: {
  title: string;
  value?: string | number;
  unit?: string;
  delta?: string;
  deltaTone?: "neutral" | "success" | "danger";
  children?: ReactNode;
  empty?: ReactNode;
  className?: string;
}) {
  const deltaColor =
    deltaTone === "success"
      ? "text-success"
      : deltaTone === "danger"
        ? "text-danger"
        : "text-fg-secondary";

  return (
    <section
      aria-label={title}
      className={cn(
        "rounded-[var(--radius-card)] bg-surface p-5 space-y-4",
        className,
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-1">
          <h3 className="text-[length:var(--font-caption-size)] font-semibold leading-[var(--font-caption-leading)] text-fg-secondary">
            {title}
          </h3>
          {value !== undefined && (
            <p className="flex items-baseline gap-1.5 tabular-nums text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
              <span>{value}</span>
              {unit && (
                <span className="text-[length:var(--font-body-size)] font-normal text-fg-secondary">
                  {unit}
                </span>
              )}
            </p>
          )}
        </div>
        {delta && (
          <span className={cn("text-[length:var(--font-caption-size)] font-semibold tabular-nums", deltaColor)}>
            {delta}
          </span>
        )}
      </div>

      {empty ? <div className="py-4">{empty}</div> : <div>{children}</div>}
    </section>
  );
}
