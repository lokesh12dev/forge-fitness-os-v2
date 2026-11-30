import Link from "next/link";
import { z } from "zod";
import { Button, Input } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { calendarDay, dateKeyInTimeZone } from "@/lib/date";
import { getScheduledRoutinesForDate } from "@/lib/plan-store";
import { readUserSchedule } from "@/lib/user-schedule";
import { saveTrainingDay } from "./actions";

export default async function TrainingDayPage({ searchParams }: {
  searchParams: Promise<{ date?: string; saved?: string; error?: string }>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const parsedDate = z.iso.date().safeParse(query.date);
  const date = parsedDate.success ? parsedDate.data : dateKeyInTimeZone(new Date(), user.timezone);
  const { state } = await readUserSchedule(user.id);
  const [planned] = getScheduledRoutinesForDate(state, date, calendarDay(date).getUTCDay());
  const override = state.dayOverrides[date];
  const selected = override === "rest" ? "rest" : override?.[0] ?? "default";
  return (
    <div className="mx-auto max-w-lg space-y-5">
      <Link href="/app/train" className="inline-flex min-h-11 items-center text-accent-text">Train</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Plan a day</h1>
      {query.saved && <p role="status">Saved for {date}.</p>}
      {query.error && <p role="alert" className="text-danger">Plan could not be saved. Try again.</p>}
      <p className="text-fg-secondary">{planned?.name ?? "No routine scheduled"} · {date}</p>
      <form action={saveTrainingDay} className="space-y-4">
        <Input label="Date" name="date" type="date" defaultValue={date} required />
        <div className="space-y-2">
          <label htmlFor="day-routine" className="block text-fg-secondary">Workout</label>
          <select id="day-routine" name="routine" defaultValue={selected}
            className="min-h-12 w-full rounded-[var(--radius-card)] bg-surface-raised px-4 text-fg">
            <option value="default">Use weekly plan</option>
            <option value="rest">Rest day</option>
            {state.routines.filter((routine) => routine.slots.length > 0).map((routine) => (
              <option key={routine.id} value={routine.id}>{routine.name}</option>
            ))}
          </select>
        </div>
        <Button type="submit">Save</Button>
      </form>
      <Link href="/app/train/plan/new" className="inline-flex min-h-11 items-center text-accent-text">Create workout for a date</Link>
      <Link href="/app/programs" className="inline-flex min-h-11 items-center text-accent-text">Create or edit routines</Link>
    </div>
  );
}
