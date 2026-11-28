import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ListRowProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  chevron?: boolean;
  href?: string;
  onClick?: () => void;
  className?: string;
}

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  chevron = false,
  href,
  onClick,
  className,
}: ListRowProps) {
  const content = (
    <div
      className={cn(
        "flex min-h-13 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors",
        (href || onClick) && "hover:bg-surface-raised/60 active:bg-surface-raised",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {leading && <span className="shrink-0">{leading}</span>}
        <div className="min-w-0 flex-1">
          <p className="text-[length:var(--font-body-size)] font-normal leading-[var(--font-body-leading)] text-fg">
            {title}
          </p>
          {subtitle && (
            <p className="text-[length:var(--font-caption-size)] leading-[var(--font-caption-leading)] text-fg-secondary">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {(trailing || chevron) && (
        <div className="flex shrink-0 items-center gap-2 text-[length:var(--font-body-size)] text-fg-secondary">
          {trailing}
          {chevron && <ChevronRight className="size-4 text-fg-tertiary" aria-hidden="true" />}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block w-full">
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="block w-full">
        {content}
      </button>
    );
  }
  return content;
}
