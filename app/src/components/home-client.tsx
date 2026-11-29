"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { MapPin, MessageCircle, Play } from "lucide-react";
import { Button, ListGroup, ListRow, Toast } from "@/components/ui";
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
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<string | null>(null);

  const heroName = props.activeWorkout ? props.activeWorkout.name : props.nextWorkout.name;
  const heroMeta = props.activeWorkout
    ? `${props.activeWorkout.totalSets} sets logged`
    : `${props.nextWorkout.durationMin} min · ${props.nextWorkout.exerciseCount} exercises`;

  function handleStart() {
    if (props.activeWorkout) {
      router.push(`/app/train/${props.activeWorkout.id}`);
      return;
    }
    startTransition(async () => {
      try {
        const fd = new FormData();
        if (props.nextWorkout.dayId) {
          fd.set("dayId", props.nextWorkout.dayId);
        }
        await startWorkout(fd);
      } catch {
        setToast("Could not start workout");
      }
    });
  }

  return (
    <div className="mx-auto max-w-[680px] space-y-8 py-4">
      <header className="space-y-1">
        <p className="text-[13px] leading-[18px] text-fg-secondary">{props.todayDateLabel}</p>
        <h1 className="text-[34px] leading-[40px] font-semibold tracking-tight text-fg">Today</h1>
      </header>

      <section className="rounded-2xl bg-surface p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-[24px] leading-[30px] font-semibold text-fg">{heroName}</h2>
          <p className="text-[15px] leading-[20px] text-fg-secondary tabular-nums">{heroMeta}</p>
        </div>
        <Button
          variant="primary"
          className="w-full"
          disabled={pending}
          onClick={handleStart}
        >
          <Play className="size-4 fill-current" aria-hidden="true" />
          <span>{props.activeWorkout ? "Resume" : "Start"}</span>
        </Button>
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

      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </div>
  );
}
