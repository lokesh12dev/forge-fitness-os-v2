"use client";

import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SidebarItem {
  id: string;
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  active?: boolean;
}

export function Sidebar({
  header,
  items,
  footer,
  label = "Sidebar Navigation",
  className,
}: {
  header?: ReactNode;
  items: readonly SidebarItem[];
  footer?: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <aside
      aria-label={label}
      className={cn(
        "hidden w-64 shrink-0 flex-col justify-between border-r border-divider bg-surface p-4 md:flex",
        className,
      )}
    >
      <div className="space-y-6">
        {header && <div className="px-2 pt-2">{header}</div>}
        <nav className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-[var(--radius-card)] px-3.5 py-2.5 text-[length:var(--font-body-size)] font-semibold transition-colors",
                  item.active
                    ? "bg-accent-subtle text-accent-text"
                    : "text-fg-secondary hover:bg-surface-raised hover:text-fg",
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      {footer && <div className="pt-4">{footer}</div>}
    </aside>
  );
}
