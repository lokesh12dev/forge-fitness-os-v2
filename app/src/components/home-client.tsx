"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  Camera,
  Check,
  Droplets,
  Flame,
  MessageCircle,
  Play,
  Plus,
  Scale,
  Trophy,
} from "lucide-react";
import {
  Button,
  ButtonLink,
  ListGroup,
  ListRow,
  Ring,
  Toast,
} from "@/components/ui";
import { ExerciseMotionDemo } from "@/components/exercise-motion";
import { addWater, logFood, startRoutineWorkout, startWorkout } from "@/app/actions";
import {
  DEFAULT_PLAN_STATE,
  getScheduledRoutinesForDate,
  loadPlanState,
  resolvePlanStateConflict,
  savePlanState,
  type PlanScheduleState,
} from "@/lib/plan-store";
import { hitRemainingProtein } from "@/lib/nutrition-engine";
import { resolveFoodPhoto } from "@/lib/opennutri-core";
import { cn } from "@/lib/utils";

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

function getGreeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function HomeClient(props: HomeClientProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [waterPending, startWaterTransition] = useTransition();
  const [foodPending, startFoodTransition] = useTransition();
  const [toast, setToast] = useState<string | null>(null);
  const [optimisticWaterDelta, setOptimisticWaterDelta] = useState(0);
  const [optimisticMacros, setOptimisticMacros] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });

  const [schedule, setSchedule] = useState<PlanScheduleState>(
    () => props.initialSchedule ?? DEFAULT_PLAN_STATE,
  );

  useEffect(() => {
    setOptimisticWaterDelta(0);
    setOptimisticMacros({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  }, [props.waterMl, props.caloriesConsumed, props.proteinConsumed]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const local = loadPlanState();
      const resolved = resolvePlanStateConflict(
        local,
        local.updatedAt ?? 0,
        props.initialSchedule ?? null,
        props.scheduleUpdatedAt ?? 0,
      );
      setSchedule(resolved);
      savePlanState(resolved);
    });
    return () => {
      active = false;
    };
  }, [props.initialSchedule, props.scheduleUpdatedAt]);

  const now = new Date();
  const scheduledToday = getScheduledRoutinesForDate(schedule, props.todayKey, now.getDay());
  const scheduledRoutine = scheduledToday[0] ?? schedule.routines[0] ?? null;

  const heroName = props.activeWorkout
    ? props.activeWorkout.name
    : scheduledRoutine?.name || props.nextWorkout.name;

  const heroMeta = props.activeWorkout
    ? `${props.activeWorkout.totalSets} sets logged · In progress`
    : `${props.nextWorkout.durationMin} min · ${props.nextWorkout.exerciseCount} exercises`;

  const visibleExercises = props.workoutExercises.slice(0, 4);
  const extraExerciseCount = Math.max(0, props.workoutExercises.length - visibleExercises.length);

  const caloriesNow = props.caloriesConsumed + optimisticMacros.calories;
  const proteinNow = props.proteinConsumed + optimisticMacros.protein;
  const carbsNow = props.carbsConsumed + optimisticMacros.carbs;
  const fatNow = props.fatConsumed + optimisticMacros.fat;
  const waterNow = props.waterMl + optimisticWaterDelta;

  const remainingCalories = Math.max(0, Math.round(props.caloriesTarget - caloriesNow));
  const remainingProtein = Math.max(0, Math.round(props.proteinTarget - proteinNow));

  const proteinNudge = useMemo(() => {
    if (remainingProtein < 8) return null;
    const picks = hitRemainingProtein(remainingProtein, remainingCalories, { maxResults: 1 });
    const top = picks[0];
    if (!top) return null;
    return {
      ...top,
      imageUrl: resolveFoodPhoto(top.foodName).imageUrl,
    };
  }, [remainingProtein, remainingCalories]);

  function handleStart() {
    startTransition(async () => {
      if (scheduledRoutine && scheduledRoutine.slots.length > 0) {
        const res = await startRoutineWorkout({
          name: scheduledRoutine.name,
          routineId: scheduledRoutine.id,
          slots: scheduledRoutine.slots.map((slot) => ({
            exerciseId: slot.exerciseId,
            sets: slot.sets,
            repsMin: slot.repsMin,
            repsMax: slot.repsMax,
            restSec: slot.restSec,
          })),
        });
        if (res.ok) {
          router.push(`/app/train/${res.workoutId}`);
          return;
        }
      }
      const fd = new FormData();
      if (props.nextWorkout.dayId) fd.set("dayId", props.nextWorkout.dayId);
      await startWorkout(fd);
    });
  }

  function handleQuickWater() {
    setOptimisticWaterDelta((d) => d + 250);
    startWaterTransition(async () => {
      await addWater(250, props.todayKey);
      setToast("+250 ml logged");
      router.refresh();
    });
  }

  function handleQuickProtein() {
    if (!proteinNudge) return;
    const sug = proteinNudge;
    setOptimisticMacros((m) => ({
      calories: m.calories + sug.calories,
      protein: m.protein + sug.proteinGrams,
      carbs: m.carbs + sug.carbs,
      fat: m.fat + sug.fat,
    }));
    const fd = new FormData();
    fd.set("name", sug.title);
    fd.set("serving", sug.serving);
    fd.set("calories", String(Math.round(sug.calories)));
    fd.set("protein", String(Math.round(sug.proteinGrams * 10) / 10));
    fd.set("carbs", String(Math.round(sug.carbs * 10) / 10));
    fd.set("fat", String(Math.round(sug.fat * 10) / 10));
    fd.set("meal", now.getHours() < 11 ? "breakfast" : now.getHours() < 16 ? "lunch" : "dinner");
    fd.set("source", "quick");
    fd.set("date", props.todayKey);

    startFoodTransition(async () => {
      await logFood(fd);
      setToast(`Added ${sug.title}`);
      router.refresh();
    });
  }

  const greeting = getGreeting(now.getHours());

  return (
    <div className="mx-auto max-w-xl space-y-7 pt-2">
      {/* Greeting + single streak */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <p className="text-[length:var(--font-caption-size)] text-fg-secondary">
            {props.todayDateLabel}
          </p>
          <h1
            suppressHydrationWarning
            className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg"
          >
            {greeting}, {props.firstName}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {props.streakDays > 0 && (
            <div className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-[length:var(--font-caption-size)] font-semibold tabular-nums text-fg">
              <Flame className="size-4 text-fg-secondary" aria-hidden="true" />
              <span>{props.streakDays}d</span>
            </div>
          )}
          <ButtonLink href="/app/coach" variant="secondary" size="md">
            <MessageCircle className="size-4 text-accent-text" aria-hidden="true" />
            <span>Coach</span>
          </ButtonLink>
        </div>
      </header>

      {/* Weekly consistency strip */}
      <section
        aria-label="Weekly training consistency"
        className="rounded-[var(--radius-card)] bg-surface px-5 py-4 space-y-3"
      >
        <div className="flex items-center justify-between text-[length:var(--font-caption-size)]">
          <span className="font-medium text-fg-secondary">This week</span>
          <span className="font-semibold tabular-nums text-fg">
            {props.weekSessionsDone} of {props.weekSessionsTarget} sessions
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {props.weekDays.map((day) => (
            <div key={day.key} className="flex flex-col items-center gap-1.5">
              <div
                role="img"
                className={cn(
                  "grid size-9 place-items-center rounded-full text-[length:var(--font-caption-size)] font-semibold transition-colors",
                  day.trained
                    ? "bg-accent-subtle text-accent-text"
                    : day.isToday
                      ? "bg-surface-raised text-fg ring-2 ring-accent"
                      : "bg-surface-raised text-fg-secondary",
                )}
                aria-label={`${day.label}${day.isToday ? " (Today)" : ""}${day.trained ? " — Completed" : ""}`}
              >
                {day.trained ? <Check className="size-4" aria-hidden="true" /> : day.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Next Workout Hero Card */}
      <section aria-label="Next workout" className="rounded-[var(--radius-card)] bg-surface p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg">
              {heroName}
            </h2>
            <p className="text-[length:var(--font-body-size)] text-fg-secondary tabular-nums">
              {heroMeta}
            </p>
          </div>
          {!props.activeWorkout && (
            <Link
              href="/app/programs"
              className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-[length:var(--font-caption-size)] font-semibold text-accent-text hover:bg-surface-raised"
            >
              Change
            </Link>
          )}
        </div>

        {visibleExercises.length > 0 && (
          <div className="divide-y divide-divider rounded-[var(--radius-card)] bg-surface-raised/60">
            {visibleExercises.map((ex) => (
              <div key={ex.id} className="flex items-center gap-3 px-3 py-2.5">
                <ExerciseMotionDemo
                  openGymId={ex.openGymId}
                  name={ex.name}
                  size="sm"
                  className="size-10 rounded-[var(--radius-card)]"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[length:var(--font-body-size)] font-medium text-fg">
                    {ex.name}
                  </p>
                  <p className="text-[length:var(--font-caption-size)] text-fg-secondary tabular-nums">
                    {ex.detail}
                  </p>
                </div>
                {ex.done && (
                  <Check className="size-4 shrink-0 text-accent-text" aria-hidden="true" />
                )}
              </div>
            ))}
            {extraExerciseCount > 0 && (
              <div className="px-3.5 py-2 text-[length:var(--font-caption-size)] text-fg-secondary">
                +{extraExerciseCount} more {extraExerciseCount === 1 ? "exercise" : "exercises"}
              </div>
            )}
          </div>
        )}

        {props.activeWorkout ? (
          <ButtonLink href={`/app/train/${props.activeWorkout.id}`} variant="primary" size="lg" fullWidth>
            <Play className="size-4 fill-current" aria-hidden="true" />
            <span>Resume</span>
          </ButtonLink>
        ) : (
          <Button variant="primary" size="lg" fullWidth loading={pending} onClick={handleStart}>
            <Play className="size-4 fill-current" aria-hidden="true" />
            <span>Start</span>
          </Button>
        )}
      </section>

      {/* Fuel & Hydration Card */}
      <section aria-label="Fuel and hydration" className="rounded-[var(--radius-card)] bg-surface p-6 space-y-5">
        <Link href="/app/nutrition" className="block space-y-5 transition-opacity hover:opacity-95">
          <div className="flex items-center justify-around">
            <Ring
              value={caloriesNow}
              max={props.caloriesTarget}
              label="Calories"
              centerValue={Math.round(caloriesNow).toLocaleString()}
              centerUnit={`/${props.caloriesTarget.toLocaleString()}`}
              tone="accent"
              size={112}
            />
            <Ring
              value={proteinNow}
              max={props.proteinTarget}
              label="Protein"
              centerValue={`${Math.round(proteinNow)}g`}
              centerUnit={`/${props.proteinTarget}g`}
              tone="accent"
              size={112}
            />
          </div>

          <div className="flex items-center justify-between border-t border-divider pt-3.5 text-[length:var(--font-caption-size)] tabular-nums text-fg-secondary">
            <span>{Math.round(carbsNow)}g C · {Math.round(fatNow)}g F</span>
            <span className="font-medium text-fg">
              {remainingCalories > 0
                ? `${remainingCalories.toLocaleString()} kcal left`
                : "Calorie target hit"}
            </span>
          </div>
        </Link>

        {/* 1-tap Hydration */}
        <div className="flex items-center justify-between gap-3 border-t border-divider pt-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-card)] bg-accent-subtle text-accent-text">
              <Droplets className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[length:var(--font-body-size)] font-medium text-fg">Water</p>
              <p className="text-[length:var(--font-caption-size)] text-fg-secondary tabular-nums">
                {waterNow.toLocaleString()} / {props.waterTargetMl.toLocaleString()} ml
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={waterPending}
            onClick={handleQuickWater}
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>250 ml</span>
          </Button>
        </div>

        {/* 1-tap Smart Protein Gap Nudge */}
        {proteinNudge && (
          <div className="flex items-center justify-between gap-3 border-t border-divider pt-4">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={proteinNudge.imageUrl}
                alt={proteinNudge.title}
                loading="lazy"
                className="size-10 shrink-0 rounded-[var(--radius-card)] bg-surface-raised object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-[length:var(--font-body-size)] font-medium text-fg">
                  {proteinNudge.title}
                </p>
                <p className="truncate text-[length:var(--font-caption-size)] text-fg-secondary tabular-nums">
                  +{proteinNudge.proteinGrams}g P · {proteinNudge.calories} kcal ({remainingProtein}g left)
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={foodPending}
              onClick={handleQuickProtein}
            >
              Add
            </Button>
          </div>
        )}
      </section>

      {/* Clean Shortcuts & Snapshot */}
      <ListGroup title="Quick Access">
        <ListRow
          leading={<Camera className="size-5" aria-hidden="true" />}
          title="Form Check"
          href="/app/form-check"
          chevron
        />
        <ListRow
          leading={<Scale className="size-5" aria-hidden="true" />}
          title="Body Weight"
          subtitle={
            props.latestWeightKg != null
              ? `${props.latestWeightKg} kg${
                  props.weightDeltaKg != null && props.weightDeltaKg !== 0
                    ? ` · ${props.weightDeltaKg > 0 ? "+" : ""}${props.weightDeltaKg} kg`
                    : ""
                }`
              : "Log your morning weigh-in"
          }
          href="/app/progress"
          chevron
        />
        {(props.latestPR || props.lastSession) && (
          <ListRow
            leading={<Trophy className="size-5" aria-hidden="true" />}
            title={props.latestPR ? `PR: ${props.latestPR.exerciseName}` : props.lastSession!.name}
            subtitle={
              props.latestPR
                ? `${props.latestPR.value} kg e1RM`
                : `${props.lastSession!.totalVolume.toLocaleString()} kg · ${props.lastSession!.durationMin} min`
            }
            href="/app/progress"
            chevron
          />
        )}
      </ListGroup>

      <Toast message={toast} tone="success" onDismiss={() => setToast(null)} />
    </div>
  );
}
