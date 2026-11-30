import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatPrice, formatVisit } from "@/lib/marketplace";
import { Button } from "@/components/ui";
import { cancelVisit, submitGymReview } from "@/app/gyms/actions";

const messages = new Map([
  ["reserved", "Visit reserved."], ["cancelled", "Visit cancelled."], ["reviewed", "Review posted."],
  ["review-invalid", "A checked-in visit can be reviewed once per gym."],
  ["unavailable", "That visit is no longer available."], ["demo", "Create a client account to book a visit."],
]);

export default async function GymBookings({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const user = await requireUser();
  const { result } = await searchParams;
  const visits = await db.all<{
    id: string; name: string; startsAt: number; checkedIn: number | null; cancelled: number | null;
    reviewed: number; pricePaise: number;
  }>(sql`SELECT v.id, gym.name, slot.starts_at AS startsAt, v.checked_in_at AS checkedIn, v.cancelled_at AS cancelled,
    slot.price_paise AS pricePaise, EXISTS (SELECT 1 FROM gym_reviews WHERE gym_id = gym.id AND member_id = v.member_id) AS reviewed
    FROM gym_visits v JOIN gym_visit_slots slot ON slot.id = v.slot_id JOIN gym_listings gym ON gym.id = slot.gym_id
    WHERE v.member_id = ${user.id} ORDER BY slot.starts_at DESC LIMIT 50`);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/gyms" className="inline-flex min-h-11 items-center text-accent-text">Find a gym</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Gym bookings</h1>
      {result && messages.has(result) && <p role="status">{messages.get(result)}</p>}
      {visits.length === 0 && <p className="text-fg-secondary">Your bookings appear here.</p>}
      <ul className="space-y-4">
        {visits.map((visit) => (
          <li key={visit.id} className="space-y-3 rounded-[var(--radius-card)] bg-surface p-4">
            <h2 className="text-[length:var(--font-heading-size)] font-semibold">{visit.name}</h2>
            <p className="text-fg-secondary">{formatVisit.format(visit.startsAt)} IST · {formatPrice(visit.pricePaise)}</p>
            <p>{visit.cancelled ? "Cancelled" : visit.checkedIn ? "Checked in" : visit.startsAt > Date.now() ? "Reserved" : "Visit ended"}</p>
            {!visit.cancelled && <a href={`/api/gym-bookings/${visit.id}/calendar`}
              className="inline-flex min-h-11 items-center text-accent-text">Add to calendar</a>}
            {!visit.cancelled && !visit.checkedIn && visit.startsAt > Date.now() && (
              <form action={cancelVisit}>
                <input type="hidden" name="visit" value={visit.id} />
                <Button type="submit" variant="secondary">Cancel visit</Button>
              </form>
            )}
            {visit.checkedIn && !visit.reviewed && (
              <details>
                <summary className="min-h-11 cursor-pointer text-accent-text">Write review</summary>
                <form action={submitGymReview} className="space-y-3">
                  <input type="hidden" name="visit" value={visit.id} />
                  <label className="block">Rating
                    <select name="rating" className="ml-3 min-h-11 rounded-[var(--radius-card)] bg-surface-raised px-3">
                      {[5, 4, 3, 2, 1].map((rating) => <option key={rating}>{rating}</option>)}
                    </select>
                  </label>
                  <label className="block">Review
                    <textarea name="review" required minLength={3} maxLength={1000}
                      className="mt-2 block w-full rounded-[var(--radius-card)] bg-surface-raised p-3" />
                  </label>
                  <Button type="submit">Post review</Button>
                </form>
              </details>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
