import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "./button";

export function EmptyState({
  icon,
  title,
  line,
  actionLabel,
  onAction,
  href,
  className,
}: {
  icon?: ReactNode;
  title: string;
  line: string;
  actionLabel?: string;
  onAction?: () => void;
  href?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[var(--radius-card)] bg-surface px-6 py-10 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-4 grid size-12 place-items-center rounded-full bg-accent-subtle text-accent-text">
          {icon}
        </div>
      )}
      <h3 className="text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-[length:var(--font-body-size)] leading-[var(--font-body-leading)] text-fg-secondary">
        {line}
      </p>
      {actionLabel && (
        <div className="mt-6">
          {href ? (
            <ButtonLink href={href} variant="primary" size="md">
              {actionLabel}
            </ButtonLink>
          ) : (
            onAction && (
              <Button variant="primary" size="md" onClick={onAction}>
                {actionLabel}
              </Button>
            )
          )}
        </div>
      )}
    </div>
  );
}
