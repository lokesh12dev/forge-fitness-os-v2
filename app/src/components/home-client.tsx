"use client";

import Link from "next/link";
import { MapPin, MessageCircle } from "lucide-react";
import { Button, ButtonLink, ListGroup, ListRow } from "@/components/ui";
import { startWorkout } from "@/app/actions";
import type { PlanScheduleState } from "@/lib/plan-store";

export type HomeWorkoutPreviewItem = {
  id: string;
  name: string;
  openGymId?: string;
  detail: string;
  done?: boolean;
};

export type HomeWeekDay = {
  key: string;
  label: string;
  trained: boolean;
  isToday: boolean;
};

export type HomeClientProps = {
  firstName: string;
  todayKey: string;
  todayDateLabel: string;
  streakDays: number;
  weekDays: HomeWeekDay[];
  weekSessionsDone: number;
  weekSessionsTarget: number;
  activeWorkout: {
    id: string;
    name: string;
    totalSets: number;
  } | null;
  nextWorkout: {
    name: string;
    durationMin: number;
    exerciseCount: number;
    dayId: string;
    scheduledId?: string;
    restDay: boolean;
  };
  workoutExercises: HomeWorkoutPreviewItem[];
  caloriesConsumed: number;
  caloriesTarget: number;
  proteinConsumed: number;
  proteinTarget: number;
  carbsConsumed: number;
  fatConsumed: number;
  waterMl: number;
  waterTargetMl: number;
  latestWeightKg: number | null;
  weightDeltaKg: number | null;
  latestPR: { exerciseName: string; value: number } | null;
  lastSession: { name: string; totalVolume: number; durationMin: number } | null;
  initialSchedule?: PlanScheduleState;
  scheduleUpdatedAt?: number;
};

export function HomeClient(props: HomeClientProps) {
  const heroName = props.activeWorkout?.name ?? (props.nextWorkout.restDay ? "Rest day" : props.nextWorkout.name);
  const heroMeta = props.activeWorkout
    ? `${props.activeWorkout.totalSets} sets logged`
    : `${props.nextWorkout.durationMin} min · ${props.nextWorkout.exerciseCount} exercises`;

  return (
    <div className="mx-auto max-w-[680px] space-y-8 py-4">
      <header className="space-y-1">
        <p className="text-[13px] leading-[18px] text-fg-secondary">{props.todayDateLabel}</p>
        <h1 className="text-[34px] leading-[40px] font-semibold tracking-tight text-fg">Today</h1>
      </header>

      <section className="rounded-2xl bg-surface p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-[24px] leading-[30px] font-semibold text-fg">{heroName}</h2>
          {(props.activeWorkout || !props.nextWorkout.restDay) && (
            <p className="text-[length:var(--font-caption-size)] text-fg-secondary tabular-nums">{heroMeta}</p>
          )}
        </div>
        {props.activeWorkout ? (
          <ButtonLink href={`/app/train/${props.activeWorkout.id}`} fullWidth>Resume</ButtonLink>
        ) : props.nextWorkout.restDay ? (
          <ButtonLink href="/app/train/plan" variant="secondary">Edit plan</ButtonLink>
        ) : (
          <form action={startWorkout}>
            <input type="hidden" name="dayId" value={props.nextWorkout.dayId} />
            <input type="hidden" name="scheduledId" value={props.nextWorkout.scheduledId ?? ""} />
            <Button type="submit" fullWidth>Start</Button>
          </form>
        )}
      </section>

      <section className="grid grid-cols-2 gap-4">
        <Link
          href="/app/nutrition"
          className="rounded-2xl bg-surface p-5 transition-colors hover:bg-surface-raised"
        >
          <p className="text-[13px] leading-[18px] text-fg-secondary">Calories</p>
          <p className="mt-1 text-[24px] leading-[30px] font-semibold text-fg tabular-nums">
            {Math.round(props.caloriesConsumed)}
            <span className="text-[15px] font-normal text-fg-secondary">
              {" "}
              / {Math.round(props.caloriesTarget)}
            </span>
          </p>
        </Link>
        <Link
          href="/app/nutrition"
          className="rounded-2xl bg-surface p-5 transition-colors hover:bg-surface-raised"
        >
          <p className="text-[13px] leading-[18px] text-fg-secondary">Protein</p>
          <p className="mt-1 text-[24px] leading-[30px] font-semibold text-fg tabular-nums">
            {Math.round(props.proteinConsumed)}g
            <span className="text-[15px] font-normal text-fg-secondary">
              {" "}
              / {Math.round(props.proteinTarget)}g
            </span>
          </p>
        </Link>
      </section>

      <ListGroup>
        <ListRow
          title="Message coach"
          subtitle="Training and nutrition"
          href="/app/chat"
          leading={<MessageCircle className="size-5 text-accent-text" aria-hidden="true" />}
        />
        <ListRow
          title="Gyms"
          subtitle="Find and book nearby"
          href="/gyms"
          leading={<MapPin className="size-5 text-fg-secondary" aria-hidden="true" />}
        />
      </ListGroup>

    </div>
  );
}
