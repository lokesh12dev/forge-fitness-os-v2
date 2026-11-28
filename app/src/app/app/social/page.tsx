import { Flame, Trophy } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getWorkspace, leaderboard } from "@/lib/queries";
import { joinChallenge } from "@/app/actions";
import { Button, ListGroup, ListRow } from "@/components/ui";
import { FollowSuggestedButton, LeaderboardCardList } from "@/components/social-actions";

export default async function SocialPage() {
  const user = await requireUser();
  const ws = await getWorkspace(user.id);
  const board = leaderboard(ws);

  const suggested = ws.users
    .filter((u) => u.id !== user.id && !u.isDemo && u.privacyVisibility !== "private")
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-2xl space-y-9 pt-2">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
          Community
        </h1>
        {user.streak > 0 && (
          <div className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-[length:var(--font-caption-size)] font-semibold tabular-nums text-fg">
            <Flame className="size-4 text-warning" aria-hidden="true" />
            <span>{user.streak}d</span>
          </div>
        )}
      </header>

      <section aria-label="Weekly leaderboard" className="space-y-3">
        <h2 className="px-4 text-[length:var(--font-caption-size)] font-semibold text-fg-secondary">
          Weekly Volume
        </h2>
        <LeaderboardCardList rows={board} />
      </section>

      {ws.challenges.length > 0 && (
        <ListGroup title="Challenges">
          {ws.challenges.slice(0, 4).map((ch) => (
            <ListRow
              key={ch.id}
              title={ch.title}
              subtitle={`${ch.participants} joined`}
              leading={<Trophy className="size-5 text-accent-text" aria-hidden="true" />}
              trailing={
                <form action={joinChallenge}>
                  <input type="hidden" name="challengeId" value={ch.id} />
                  <Button type="submit" variant={ch.joined ? "secondary" : "primary"}>
                    {ch.joined ? "Joined" : "Join"}
                  </Button>
                </form>
              }
            />
          ))}
        </ListGroup>
      )}

      {suggested.length > 0 && (
        <ListGroup title="Athletes">
          {suggested.map((athlete) => (
            <ListRow
              key={athlete.id}
              title={athlete.name}
              subtitle={`${athlete.streak}d streak`}
              trailing={
                <FollowSuggestedButton
                  userId={athlete.id}
                  initialFollowing={ws.following.has(athlete.id)}
                />
              }
            />
          ))}
        </ListGroup>
      )}
    </div>
  );
}
