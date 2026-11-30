"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen, Calendar, Camera, Dumbbell, Play, Search } from "lucide-react";
import {
  Button,
  ButtonLink,
  EmptyState,
  Input,
  ListGroup,
  ListRow,
  SegmentedControl,
} from "@/components/ui";
import { ExerciseMotionDemo } from "@/components/exercise-motion";
import { startWorkout } from "@/app/actions";
import { formatDuration } from "@/lib/utils";

type TrainTab = "programs" | "library" | "history";

export type TrainClientProps = {
  activeWorkout: {
    id: string;
    name: string;
    totalSets: number;
  } | null;
  enrolledProgramName: string;
  upcomingDay: {
    id: string;
    name: string;
    durationMin: number;
    scheduledId?: string;
    restDay: boolean;
    exerciseCount: number;
  };
  programDays: Array<{
    id: string;
    name: string;
    exerciseCount: number;
  }>;
  exerciseCount: number;
  librarySample: Array<{
    id: string;
    name: string;
    primaryMuscle: string;
    equipment: string;
    openGymId?: string;
  }>;
  recentWorkouts: Array<{
    id: string;
    name: string;
    dateLabel: string;
    durationSec: number;
  }>;
};

export function TrainClient(props: TrainClientProps) {
  const [tab, setTab] = useState<TrainTab>("programs");
  const [query, setQuery] = useState("");

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? props.librarySample.filter(
          (ex) =>
            ex.name.toLowerCase().includes(q) ||
            ex.primaryMuscle.toLowerCase().includes(q) ||
            ex.equipment.toLowerCase().includes(q),
        )
      : props.librarySample;
    return list.slice(0, 12);
  }, [props.librarySample, query]);

  return (
    <div className="mx-auto max-w-2xl space-y-8 pt-2">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
          Train
        </h1>

        <SegmentedControl
          label="Train view"
          value={tab}
          onChange={setTab}
          options={[
            { value: "programs", label: "Programs" },
            { value: "library", label: "Library" },
            { value: "history", label: "History" },
          ]}
        />
      </header>

      {/* PROGRAMS TAB */}
      {tab === "programs" && (
        <div className="space-y-8">
          {props.activeWorkout ? (
            <section aria-label="Active workout" className="rounded-[var(--radius-card)] bg-surface p-6 space-y-5">
              <div>
                <h2 className="text-[length:var(--font-heading-size)] font-semibold text-fg">
                  {props.activeWorkout.name}
                </h2>
                <p className="mt-1 text-[length:var(--font-body-size)] text-fg-secondary tabular-nums">
                  {props.activeWorkout.totalSets} sets logged
                </p>
              </div>
              <ButtonLink href={`/app/train/${props.activeWorkout.id}`} variant="primary" size="lg" fullWidth>
                <Play className="size-4 fill-current" aria-hidden="true" />
                <span>Resume</span>
              </ButtonLink>
            </section>
          ) : (
            <section aria-label="Active program" className="rounded-[var(--radius-card)] bg-surface p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[length:var(--font-heading-size)] font-semibold text-fg">
                    {props.enrolledProgramName}
                  </h2>
                  <p className="mt-1 text-[length:var(--font-body-size)] text-fg-secondary tabular-nums">
                    {props.upcomingDay.restDay ? "Rest day" : `${props.upcomingDay.name} · ${props.upcomingDay.durationMin} min`}
                  </p>
                </div>
                <Link
                  href="/app/train/plan"
                  className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-[length:var(--font-caption-size)] font-semibold text-accent-text hover:bg-surface-raised"
                >
                  Edit
                </Link>
              </div>

              {!props.upcomingDay.restDay && <form action={startWorkout}>
                <input type="hidden" name="dayId" value={props.upcomingDay.id} />
                <input type="hidden" name="scheduledId" value={props.upcomingDay.scheduledId ?? ""} />
                <Button type="submit" variant="primary" size="lg" fullWidth>
                  <Play className="size-4 fill-current" aria-hidden="true" />
                  <span>Start</span>
                </Button>
              </form>}
            </section>
          )}

          {props.programDays.length > 0 && (
            <ListGroup title="Split">
              {props.programDays.map((day) => (
                <ListRow
                  key={day.id}
                  title={day.name}
                  leading={<Calendar className="size-5 text-fg-secondary" aria-hidden="true" />}
                  trailing={`${day.exerciseCount} lifts`}
                  chevron
                  href="/app/programs"
                />
              ))}
            </ListGroup>
          )}
        </div>
      )}

      {/* LIBRARY TAB */}
      {tab === "library" && (
        <div className="space-y-6">
          <Input
            placeholder={`Search ${props.exerciseCount.toLocaleString("en-IN")} exercises`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            trailing={<Search className="size-4" aria-hidden="true" />}
          />

          <ListGroup>
            <ListRow
              title="All Exercises"
              leading={<BookOpen className="size-5 text-accent-text" aria-hidden="true" />}
              trailing={props.exerciseCount.toLocaleString("en-IN")}
              chevron
              href="/app/exercises"
            />
            <ListRow
              title="Form Check"
              leading={<Camera className="size-5 text-accent-text" aria-hidden="true" />}
              chevron
              href="/app/form-check"
            />
          </ListGroup>

          {filteredExercises.length > 0 && (
            <ListGroup title={query.trim() ? "Matches" : "Popular"}>
              {filteredExercises.map((ex) => (
                <ListRow
                  key={ex.id}
                  title={ex.name}
                  subtitle={`${ex.primaryMuscle} · ${ex.equipment}`}
                  leading={
                    <ExerciseMotionDemo
                      openGymId={ex.openGymId}
                      name={ex.name}
                      size="sm"
                      className="size-11 rounded-[var(--radius-card)]"
                    />
                  }
                  chevron
                  href={`/app/exercises?q=${encodeURIComponent(ex.name)}`}
                />
              ))}
            </ListGroup>
          )}
        </div>
      )}

      {/* HISTORY TAB */}
      {tab === "history" && (
        props.recentWorkouts.length > 0 ? (
          <ListGroup title="Completed">
            {props.recentWorkouts.map((w) => (
              <ListRow
                key={w.id}
                title={w.name}
                subtitle={w.dateLabel}
                leading={<Dumbbell className="size-5 text-fg-secondary" aria-hidden="true" />}
                trailing={formatDuration(w.durationSec)}
                chevron
                href={`/app/train/${w.id}/summary`}
              />
            ))}
          </ListGroup>
        ) : (
          <EmptyState
            icon={<Dumbbell className="size-5" aria-hidden="true" />}
            title="No sessions yet"
            line="Finish a workout to see your training log."
            actionLabel="Start"
            onAction={() => setTab("programs")}
          />
        )
      )}
    </div>
  );
}
