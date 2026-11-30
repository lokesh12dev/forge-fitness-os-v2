"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Dumbbell,
  Flame,
  MessageCircle,
  Play,
  User,
  Utensils,
} from "lucide-react";
import { Sidebar, TabBar } from "@/components/ui";

export interface ShellUser {
  id: string;
  name: string;
  initials: string;
  streak: number;
  isDemo?: boolean;
  themePref?: "system" | "light" | "dark";
  textScale?: "default" | "large" | "100" | "125" | "150" | "200";
  reduceMotion?: boolean;
  hapticsEnabled?: boolean;
}

export type ActiveWorkoutRef = {
  id: string;
  name: string;
  startedAt: string;
} | null;

function resolvePageTitle(pathname: string): string {
  if (pathname === "/app") return "Today";
  if (pathname.startsWith("/app/train/") && pathname.endsWith("/summary")) return "Summary";
  if (pathname.startsWith("/app/train/plan")) return "Train";
  if (pathname.startsWith("/app/train/")) return "Workout";
  if (pathname.startsWith("/app/train")) return "Train";
  if (pathname.startsWith("/app/programs")) return "Programs";
  if (pathname.startsWith("/app/exercises")) return "Exercises";
  if (pathname.startsWith("/app/form-check")) return "Form review";
  if (pathname.startsWith("/app/nutrition")) return "Eat";
  if (pathname.startsWith("/app/progress")) return "Progress";
  if (pathname.startsWith("/app/chat")) return "Chat";
  if (pathname.startsWith("/app/social")) return "Community";
  if (pathname.startsWith("/app/settings")) return "You";
  return "FORGE";
}

export function AppShell({
  user,
  activeWorkout = null,
  children,
}: {
  user: ShellUser;
  activeWorkout?: ActiveWorkoutRef;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  useEffect(() => {
    if (user.isDemo) return;
    const controller = new AbortController();
    async function refreshUnread() {
      if (document.visibilityState === "hidden") return;
      try {
        const response = await fetch("/api/chat/unread", { signal: controller.signal });
        if (!response.ok) return;
        const { count } = await response.json();
        if (typeof count === "number") setUnreadChatCount(count);
      } catch {
        // Refresh automatically on the next interval or navigation.
      }
    }
    void refreshUnread();
    const timer = window.setInterval(refreshUnread, 15000);
    window.addEventListener("focus", refreshUnread);
    window.addEventListener("forge-chat-read", refreshUnread);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshUnread);
      window.removeEventListener("forge-chat-read", refreshUnread);
    };
  }, [pathname, user.id, user.isDemo]);

  const isActiveSessionScreen =
    pathname.startsWith("/app/train/") && !pathname.startsWith("/app/train/plan") && !pathname.endsWith("/summary");

  useEffect(() => {
    const html = document.documentElement;
    const pref = user.themePref ?? "system";
    try {
      const localTheme = localStorage.getItem("forge_theme");
      const activeTheme = localTheme || pref;
      const resolved =
        activeTheme === "light" || activeTheme === "dark"
          ? activeTheme
          : window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
      html.setAttribute("data-theme", resolved);
      html.style.colorScheme = resolved;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", resolved === "dark" ? "#000000" : "#F5F5F7");

      const localScale = localStorage.getItem("forge_text_scale") ?? user.textScale;
      if (localScale === "large" || localScale === "125") {
        html.setAttribute("data-text-scale", "125");
      } else if (localScale === "150" || localScale === "200") {
        html.setAttribute("data-text-scale", localScale);
      } else {
        html.removeAttribute("data-text-scale");
      }

      const localReduce = localStorage.getItem("forge_reduce_motion");
      if (localReduce === "true" || (localReduce === null && user.reduceMotion)) {
        html.setAttribute("data-reduce-motion", "true");
      }

      if (typeof user.hapticsEnabled === "boolean" && localStorage.getItem("forge_haptics") === null) {
        localStorage.setItem("forge_haptics", String(user.hapticsEnabled));
      }
    } catch {
      /* ignore */
    }
  }, [user.themePref, user.textScale, user.reduceMotion, user.hapticsEnabled]);

  const navItems = [
    {
      id: "today",
      label: "Today",
      href: "/app",
      icon: Flame,
      active: pathname === "/app",
    },
    {
      id: "train",
      label: "Train",
      href: "/app/train",
      icon: Dumbbell,
      active:
        pathname.startsWith("/app/train") ||
        pathname.startsWith("/app/programs") ||
        pathname.startsWith("/app/exercises") ||
        pathname.startsWith("/app/form-check"),
    },
    {
      id: "eat",
      label: "Eat",
      href: "/app/nutrition",
      icon: Utensils,
      active: pathname.startsWith("/app/nutrition"),
    },
    {
      id: "progress",
      label: "Progress",
      href: "/app/progress",
      icon: BarChart3,
      active: pathname.startsWith("/app/progress"),
    },
    {
      id: "you",
      label: "You",
      href: "/app/settings",
      icon: User,
      active:
        pathname.startsWith("/app/settings") ||
        pathname.startsWith("/app/social") ||
        pathname.startsWith("/app/coach"),
    },
  ] as const;

  const title = resolvePageTitle(pathname);

  if (isActiveSessionScreen) {
    return (
      <div className="min-h-screen bg-canvas text-fg">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent-fill focus:px-4 focus:py-2 focus:text-accent-on-fill"
        >
          Skip to content
        </a>
        <main id="main-content" className="min-h-screen">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-fg md:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent-fill focus:px-4 focus:py-2 focus:text-accent-on-fill"
      >
        Skip to content
      </a>

      <Sidebar
        header={
          <Link href="/app" className="inline-flex items-center gap-2.5 text-fg">
            <span className="grid size-9 place-items-center rounded-full bg-accent-fill text-[length:var(--font-body-size)] font-bold text-accent-on-fill">
              F
            </span>
            <span className="text-[length:var(--font-heading-size)] font-semibold tracking-[var(--font-heading-tracking)]">
              FORGE
            </span>
          </Link>
        }
        items={navItems}
        footer={
          activeWorkout ? (
            <Link
              href={`/app/train/${activeWorkout.id}`}
              className="flex min-h-12 items-center gap-3 rounded-[var(--radius-card)] bg-accent-subtle px-3.5 py-2.5 text-accent-text"
            >
              <Play className="size-4 fill-current shrink-0" aria-hidden="true" />
              <span className="truncate text-[length:var(--font-caption-size)] font-semibold">
                Resume · {activeWorkout.name}
              </span>
            </Link>
          ) : null
        }
        className="sticky top-0 h-screen"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 bg-canvas/90 px-5 backdrop-blur-md md:h-12 md:px-6">
          <span className="text-[length:var(--font-caption-size)] font-semibold text-fg-secondary">
            {title}
          </span>

          <div className="ml-auto flex items-center gap-2">
            {activeWorkout && (
              <Link
                href={`/app/train/${activeWorkout.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-subtle px-4 text-[length:var(--font-caption-size)] font-semibold text-accent-text md:hidden"
              >
                <Play className="size-3.5 fill-current" aria-hidden="true" />
                <span>Resume</span>
              </Link>
            )}
            <Link
              href="/app/chat"
              aria-label={unreadChatCount > 0 ? `Chat (${unreadChatCount} unread)` : "Chat"}
              className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-fg hover:bg-surface"
            >
              <MessageCircle className="size-5" strokeWidth={1.75} aria-hidden="true" />
              {unreadChatCount > 0 && (
                <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-accent-fill px-1 text-[11px] font-semibold leading-4 text-accent-on-fill tabular-nums">
                  {unreadChatCount > 99 ? "99+" : unreadChatCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-4xl flex-1 px-5 pb-28 pt-2 scroll-pb-28 md:px-6 md:pb-12 md:pt-4"
        >
          {children}
        </main>
      </div>

      <TabBar items={navItems} />
    </div>
  );
}
