"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

export interface TabBarItem {
  id: string;
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  active?: boolean;
}

export function TabBar({
  items,
  label = "Primary Navigation",
  className,
}: {
  items: readonly TabBarItem[];
  label?: string;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-divider bg-canvas md:hidden",
        className,
      )}
    >
      <div className="mx-auto flex max-w-lg items-center justify-around px-2 pb-[env(safe-area-inset-bottom)]">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 px-2 py-1.5 text-[length:var(--font-caption-size)] font-semibold transition-colors",
                item.active ? "text-accent-text" : "text-fg-secondary hover:text-fg",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
