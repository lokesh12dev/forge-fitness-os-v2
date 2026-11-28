import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ListGroup({
  title,
  footer,
  children,
  className,
}: {
  title?: string;
  footer?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-2", className)}>
      {title && (
        <h2 className="px-4 text-[length:var(--font-caption-size)] font-semibold leading-[var(--font-caption-leading)] text-fg-secondary">
          {title}
        </h2>
      )}
      <div className="overflow-hidden rounded-[var(--radius-card)] bg-surface [&>*+*]:relative [&>*+*]:before:pointer-events-none [&>*+*]:before:absolute [&>*+*]:before:left-5 [&>*+*]:before:right-0 [&>*+*]:before:top-0 [&>*+*]:before:h-px [&>*+*]:before:bg-divider">
        {children}
      </div>
      {footer && (
        <p className="px-4 text-[length:var(--font-caption-size)] leading-[var(--font-caption-leading)] text-fg-secondary">
          {footer}
        </p>
      )}
    </section>
  );
}
