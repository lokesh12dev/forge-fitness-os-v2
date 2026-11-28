"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

export function FollowSuggestedButton({
  userId,
  initialFollowing = false,
  toggleFollowAction,
}: {
  userId: string;
  initialFollowing?: boolean;
  toggleFollowAction?: (fd: FormData) => Promise<void>;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant={following ? "secondary" : "primary"}
      disabled={pending}
      onClick={() => {
        const next = !following;
        setFollowing(next);
        startTransition(async () => {
          const fd = new FormData();
          fd.set("userId", userId);
          if (toggleFollowAction) {
            await toggleFollowAction(fd);
          } else {
            const { toggleFollow } = await import("@/app/actions");
            await toggleFollow(fd);
          }
          router.refresh();
        });
      }}
    >
      {following ? "Following" : "Follow"}
    </Button>
  );
}

export type LeaderboardEntry = {
  id: string;
  name: string;
  initials: string;
  accent: string;
  streak: number;
  volume: number;
  isMe: boolean;
};

export function LeaderboardCardList({ rows }: { rows: LeaderboardEntry[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? rows : rows.slice(0, 8);

  if (rows.length <= 1) {
    return (
      <div className="rounded-[var(--radius-card)] bg-surface p-6 text-center">
        <p className="text-[length:var(--font-body-size)] font-semibold text-fg">
          No leaderboard peers yet.
        </p>
        <p className="mt-1 text-[length:var(--font-caption-size)] text-fg-secondary">
          Complete sessions to rank on weekly volume.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="divide-y divide-divider overflow-hidden rounded-[var(--radius-card)] bg-surface">
        {visible.map((row, idx) => (
          <div key={row.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="w-6 shrink-0 tabular-nums text-[length:var(--font-body-size)] font-semibold text-fg-secondary">
                {idx + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[length:var(--font-body-size)] font-semibold text-fg">
                  {row.name}
                  {row.isMe ? " (You)" : ""}
                </p>
                <p className="text-[length:var(--font-caption-size)] text-fg-secondary tabular-nums">
                  {row.streak}d streak
                </p>
              </div>
            </div>
            <span className="shrink-0 tabular-nums text-[length:var(--font-body-size)] font-semibold text-fg">
              {row.volume.toLocaleString()} kg
            </span>
          </div>
        ))}
      </div>

      {rows.length > 8 && (
        <Button variant="secondary" fullWidth onClick={() => setExpanded((v) => !v)}>
          {expanded ? "Show Top 8" : `View All (${rows.length})`}
        </Button>
      )}
    </div>
  );
}
