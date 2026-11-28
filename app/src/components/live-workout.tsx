"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Search,
  Timer,
  Trophy,
  X,
} from "lucide-react";
import { Button, Dialog, IconButton, Input, ListGroup, ListRow, Ring, Sheet, Toast } from "@/components/ui";
import {
  addExerciseToWorkout,
  completeSet,
  finishWorkout,
  swapExercise,
  undoSet,
  updateTargetSets,
} from "@/app/actions";
import { alternativesFor, e1rm } from "@/lib/engine";
import { syncManager } from "@/lib/offline-sync";
import { cn, formatClock } from "@/lib/utils";

type ExerciseLite = {
  id: string;
  slug: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  pattern: string;
  unilateral: boolean;
  difficulty: string;
  instructions: string[];
  cues: string[];
  tempo: string;
  popularity: number;
};

type SessionSet = {
  id: string;
  setIndex: number;
  weightKg: number;
  reps: number;
  rpe: number;
  isPR: boolean;
  completedAt: string;
};

export type SessionExercise = {
  id: string;
  exerciseId: string;
  position: number;
  targetSets: number;
  repsMin: number;
  repsMax: number;
  restSec: number;
  rpeTarget: number;
  supersetGroup: string | null;
  swappedFrom: string | null;
  notes: string | null;
  exercise: ExerciseLite;
  sets: SessionSet[];
  history: { weight: number; reps: number; date: string | null };
  suggestion: number;
};

export type LiveWorkoutProps = {
  workout: {
    id: string;
    name: string;
    focus: string;
    startedAt: string;
    readiness: number;
    compressed: boolean;
    totalVolume: number;
    totalSets: number;
  };
  items: SessionExercise[];
  allExercises: ExerciseLite[];
  equipment: string[];
  user: { name: string; initials: string };
  prs: { exerciseId: string; value: number }[];
};

function triggerHaptic(kind: "set" | "pr") {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  try {
    if (localStorage.getItem("forge_haptics") === "false") return;
    navigator.vibrate(kind === "pr" ? [35, 30, 60] : 20);
  } catch {
    /* ignore */
  }
}

function useElapsed(startedAt: string) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const tick = () =>
      setSec(Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);
  return sec;
}

export function LiveWorkout({
  workout,
  items: initialItems,
  allExercises,
  equipment,
}: LiveWorkoutProps) {
  const router = useRouter();
  const [items, setItems] = useState<SessionExercise[]>(initialItems);
  const [activeId, setActiveId] = useState<string>(
    initialItems.find((it) => it.sets.length < it.targetSets)?.id ?? initialItems[0]?.id ?? "",
  );
  const [drafts, setDrafts] = useState<Record<string, { weight: number; reps: number }>>(() => {
    const map: Record<string, { weight: number; reps: number }> = {};
    for (const it of initialItems) {
      const last = it.sets[it.sets.length - 1];
      map[it.id] = {
        weight: last?.weightKg ?? it.suggestion ?? it.history.weight ?? 0,
        reps: last?.reps ?? it.repsMin ?? 8,
      };
    }
    return map;
  });

  const [selectedLoggedSet, setSelectedLoggedSet] = useState<SessionSet | null>(null);
  const [restOpen, setRestOpen] = useState(false);
  const [restTotal, setRestTotal] = useState(90);
  const [restLeft, setRestLeft] = useState(0);
  const [swapOpen, setSwapOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishNotes, setFinishNotes] = useState("");
  const [toast, setToast] = useState<{ message: string; tone: "neutral" | "success" | "danger" } | null>(null);
  const [isPending, startTransition] = useTransition();

  const elapsed = useElapsed(workout.startedAt);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const snapshot = syncManager.loadActiveSnapshot(workout.id);
      if (snapshot?.state && Array.isArray(snapshot.state) && snapshot.state.length > 0) {
        setItems(snapshot.state as SessionExercise[]);
      }
    });
    return () => {
      active = false;
    };
  }, [workout.id]);

  useEffect(() => {
    syncManager.saveActiveSnapshot(workout.id, items);
  }, [workout.id, items]);

  useEffect(() => {
    return syncManager.registerFlushHandler(async (action) => {
      if (action.type === "COMPLETE_SET") {
        const p = action.payload as {
          workoutId: string;
          workoutExerciseId: string;
          exerciseId: string;
          setIndex: number;
          weightKg: number;
          reps: number;
          rpe?: number;
        };
        const res = await completeSet({
          workoutId: p.workoutId,
          workoutExerciseId: p.workoutExerciseId,
          exerciseId: p.exerciseId,
          setIndex: p.setIndex,
          weightKg: p.weightKg,
          reps: p.reps,
          rpe: p.rpe ?? 8,
        });
        return { ok: res.ok };
      }
      return { ok: true };
    });
  }, []);

  useEffect(() => {
    if (restLeft <= 0) return;
    const id = window.setInterval(() => {
      setRestLeft((prev) => {
        if (prev <= 1) {
          triggerHaptic("set");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restLeft]);

  const activeIdx = Math.max(0, items.findIndex((i) => i.id === activeId));
  const current = items[activeIdx] ?? items[0];
  const draft = current ? drafts[current.id] ?? { weight: 0, reps: 8 } : { weight: 0, reps: 8 };
  const weightStep = current?.exercise.equipment === "dumbbell" ? 2 : 2.5;

  const swapOptions = useMemo(() => {
    if (!current) return [];
    return alternativesFor(current.exercise, allExercises, equipment);
  }, [current, allExercises, equipment]);

  const addOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? allExercises.filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.primaryMuscle.toLowerCase().includes(q) ||
            e.equipment.toLowerCase().includes(q),
        )
      : allExercises;
    return list.slice(0, 20);
  }, [allExercises, searchQuery]);

  function updateDraft(patch: Partial<{ weight: number; reps: number }>) {
    if (!current) return;
    setDrafts((prev) => {
      const existing = prev[current.id] ?? { weight: 0, reps: 8 };
      return {
        ...prev,
        [current.id]: {
          weight: Math.max(0, Math.min(600, Math.round((patch.weight ?? existing.weight) * 10) / 10)),
          reps: Math.max(1, Math.min(100, Math.round(patch.reps ?? existing.reps))),
        },
      };
    });
  }

  function handleDoneSet() {
    if (!current) return;
    const setNumber = current.sets.length + 1;
    const tempId = `tmp-${Date.now()}`;
    const logged: SessionSet = {
      id: tempId,
      setIndex: setNumber,
      weightKg: draft.weight,
      reps: draft.reps,
      rpe: current.rpeTarget,
      isPR: false,
      completedAt: new Date().toISOString(),
    };

    triggerHaptic("set");
    setItems((prev) =>
      prev.map((it) => (it.id === current.id ? { ...it, sets: [...it.sets, logged] } : it)),
    );

    const restDuration = Math.max(30, current.restSec || 90);
    setRestTotal(restDuration);
    setRestLeft(restDuration);
    setRestOpen(true);

    startTransition(async () => {
      try {
        const res = await completeSet({
          workoutId: workout.id,
          workoutExerciseId: current.id,
          exerciseId: current.exerciseId,
          setIndex: setNumber,
          weightKg: draft.weight,
          reps: draft.reps,
          rpe: current.rpeTarget,
        });
        if (res.ok) {
          setItems((prev) =>
            prev.map((it) =>
              it.id === current.id
                ? {
                    ...it,
                    sets: it.sets.map((s) =>
                      s.id === tempId ? { ...s, id: res.setId, isPR: res.isPR } : s,
                    ),
                  }
                : it,
            ),
          );
          if (res.isPR) {
            triggerHaptic("pr");
            setToast({
              message: `PR! ${Math.round(e1rm(draft.weight, draft.reps))} kg e1RM`,
              tone: "success",
            });
          }
        }
      } catch {
        await syncManager.enqueue("COMPLETE_SET", {
          workoutId: workout.id,
          workoutExerciseId: current.id,
          exerciseId: current.exerciseId,
          setIndex: setNumber,
          weightKg: draft.weight,
          reps: draft.reps,
          rpe: current.rpeTarget,
        });
        setToast({ message: "Saved offline. Will sync automatically.", tone: "neutral" });
      }
    });
  }

  function handleUndoSet(setToRemove: SessionSet) {
    if (!current) return;
    setSelectedLoggedSet(null);
    setItems((prev) =>
      prev.map((it) =>
        it.id === current.id
          ? {
              ...it,
              sets: it.sets
                .filter((s) => s.id !== setToRemove.id)
                .map((s, idx) => ({ ...s, setIndex: idx + 1 })),
            }
          : it,
      ),
    );
    if (!setToRemove.id.startsWith("tmp-")) {
      startTransition(async () => {
        await undoSet(setToRemove.id);
      });
    }
  }

  function handleAddTargetSet() {
    if (!current) return;
    const nextTarget = Math.min(12, current.targetSets + 1);
    setItems((prev) =>
      prev.map((it) => (it.id === current.id ? { ...it, targetSets: nextTarget } : it)),
    );
    startTransition(async () => {
      await updateTargetSets(current.id, nextTarget);
    });
  }

  function handleSwap(newEx: ExerciseLite) {
    if (!current) return;
    setSwapOpen(false);
    setItems((prev) =>
      prev.map((it) =>
        it.id === current.id ? { ...it, exerciseId: newEx.id, exercise: newEx, sets: [] } : it,
      ),
    );
    startTransition(async () => {
      await swapExercise({
        workoutId: workout.id,
        workoutExerciseId: current.id,
        newExerciseId: newEx.id,
      });
      setToast({ message: `Swapped to ${newEx.name}`, tone: "neutral" });
    });
  }

  function handleAddExercise(newEx: ExerciseLite) {
    setAddOpen(false);
    startTransition(async () => {
      const res = await addExerciseToWorkout({ workoutId: workout.id, exerciseId: newEx.id });
      if (res.ok && res.id) {
        const added: SessionExercise = {
          id: res.id,
          exerciseId: newEx.id,
          position: items.length,
          targetSets: 3,
          repsMin: 8,
          repsMax: 12,
          restSec: 90,
          rpeTarget: 8,
          supersetGroup: null,
          swappedFrom: null,
          notes: null,
          exercise: newEx,
          sets: [],
          history: { weight: 0, reps: 0, date: null },
          suggestion: newEx.equipment === "bodyweight" ? 0 : 20,
        };
        setItems((prev) => [...prev, added]);
        setDrafts((prev) => ({ ...prev, [added.id]: { weight: added.suggestion, reps: 8 } }));
        setActiveId(added.id);
        router.refresh();
      }
    });
  }

  if (!current) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 text-center space-y-6">
        <h1 className="text-[length:var(--font-title-size)] font-bold text-fg">Empty Workout</h1>
        <Button onClick={() => setAddOpen(true)}>Add Exercise</Button>
      </div>
    );
  }

  const formCheckLift =
    current.exercise.pattern === "squat"
      ? "squat"
      : current.exercise.pattern === "hinge"
        ? "deadlift"
        : current.exercise.pattern === "vertical_push"
          ? "ohp"
          : "bench";

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-between px-5 pb-8 pt-4 md:px-6">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/app/train"
          aria-label="Back to Train"
          className="inline-grid size-11 min-h-11 min-w-11 place-items-center rounded-full bg-surface text-fg hover:bg-surface-raised"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </Link>

        <div className="text-center tabular-nums">
          <p className="text-[length:var(--font-caption-size)] font-semibold text-fg-secondary">
            {activeIdx + 1} / {items.length} · {formatClock(elapsed)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (restLeft === 0) {
                const dur = Math.max(30, current.restSec || 90);
                setRestTotal(dur);
                setRestLeft(dur);
              }
              setRestOpen(true);
            }}
            aria-label="Open rest timer"
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[length:var(--font-caption-size)] font-semibold tabular-nums",
              restLeft > 0 ? "bg-accent-subtle text-accent-text" : "bg-surface text-fg",
            )}
          >
            <Timer className="size-4" aria-hidden="true" />
            <span>{restLeft > 0 ? formatClock(restLeft) : "Rest"}</span>
          </button>

          <Button variant="ghost" onClick={() => setFinishOpen(true)}>
            Finish
          </Button>
        </div>
      </header>

      {/* Main Single-Exercise Canvas */}
      <main className="my-auto space-y-8 py-6">
        {/* Exercise switcher bar (accessible tap alternative to swiping) */}
        <div className="flex items-center gap-2">
          <IconButton
            aria-label="Previous exercise"
            variant="surface"
            disabled={activeIdx <= 0}
            onClick={() => setActiveId(items[activeIdx - 1].id)}
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </IconButton>

          <div className="flex flex-1 items-center gap-2 overflow-x-auto no-scrollbar">
            {items.map((item, idx) => {
              const doneAll = item.sets.length >= item.targetSets;
              const isCurrent = item.id === current.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "min-h-11 shrink-0 rounded-full px-4 text-[length:var(--font-caption-size)] font-semibold transition-colors",
                    isCurrent
                      ? "bg-accent-fill text-accent-on-fill"
                      : doneAll
                        ? "bg-success-subtle text-success"
                        : "bg-surface text-fg-secondary hover:text-fg",
                  )}
                >
                  {idx + 1} · {item.exercise.name.split(" ")[0]}
                </button>
              );
            })}
          </div>

          <IconButton
            aria-label="Next exercise"
            variant="surface"
            disabled={activeIdx >= items.length - 1}
            onClick={() => setActiveId(items[activeIdx + 1].id)}
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </IconButton>
        </div>

        {/* Exercise Title & Actions */}
        <div className="space-y-3">
          <div className="space-y-1">
            <h1 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
              {current.exercise.name}
            </h1>
            <p className="text-[length:var(--font-body-size)] text-fg-secondary tabular-nums">
              {current.history.weight > 0
                ? `Last ${current.history.weight} kg × ${current.history.reps}`
                : `Target ${current.repsMin}–${current.repsMax} reps`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/app/form-check?lift=${formCheckLift}`}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-[length:var(--font-caption-size)] font-semibold text-accent-text hover:bg-surface-raised"
            >
              <Camera className="size-4" aria-hidden="true" />
              <span>Form Check</span>
            </Link>
            <button
              type="button"
              onClick={() => setSwapOpen(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-[length:var(--font-caption-size)] font-semibold text-fg-secondary hover:text-fg"
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
              <span>Swap</span>
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-[length:var(--font-caption-size)] font-semibold text-fg-secondary hover:text-fg"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>

        {/* Set Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: Math.max(current.targetSets, current.sets.length) }, (_, idx) => {
            const logged = current.sets[idx];
            const isNext = idx === current.sets.length;
            return (
              <button
                key={idx}
                type="button"
                disabled={!logged}
                onClick={() => {
                  if (logged) setSelectedLoggedSet(logged);
                }}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[length:var(--font-caption-size)] font-semibold tabular-nums transition-colors",
                  logged
                    ? logged.isPR
                      ? "bg-success-subtle text-success"
                      : "bg-surface-raised text-fg"
                    : isNext
                      ? "bg-accent-subtle text-accent-text"
                      : "bg-surface text-fg-tertiary",
                )}
              >
                {logged ? (
                  <>
                    {logged.isPR && <Trophy className="size-3.5" aria-hidden="true" />}
                    <span>
                      {idx + 1} · {logged.weightKg}×{logged.reps}
                    </span>
                  </>
                ) : (
                  <span>Set {idx + 1}</span>
                )}
              </button>
            );
          })}
          <IconButton aria-label="Add target set" variant="surface" onClick={handleAddTargetSet}>
            <Plus className="size-4" aria-hidden="true" />
          </IconButton>
        </div>

        {/* Huge Weight & Reps Controls (Thumb-Friendly) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[var(--radius-card)] bg-surface p-5 space-y-3">
            <label
              htmlFor="weight-input"
              className="block text-[length:var(--font-caption-size)] font-semibold text-fg-secondary"
            >
              Weight (kg)
            </label>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Decrease weight"
                onClick={() => updateDraft({ weight: draft.weight - weightStep })}
                className="inline-grid size-13 min-h-13 min-w-13 shrink-0 place-items-center rounded-full bg-surface-raised text-fg active:scale-95"
              >
                <Minus className="size-5" aria-hidden="true" />
              </button>
              <input
                id="weight-input"
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0}
                max={600}
                value={draft.weight}
                onChange={(e) => updateDraft({ weight: Number(e.target.value) || 0 })}
                className="w-full bg-transparent text-center tabular-nums text-[length:var(--font-title-size)] font-bold text-fg focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase weight"
                onClick={() => updateDraft({ weight: draft.weight + weightStep })}
                className="inline-grid size-13 min-h-13 min-w-13 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent-text active:scale-95"
              >
                <Plus className="size-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="rounded-[var(--radius-card)] bg-surface p-5 space-y-3">
            <label
              htmlFor="reps-input"
              className="block text-[length:var(--font-caption-size)] font-semibold text-fg-secondary"
            >
              Reps
            </label>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Decrease reps"
                onClick={() => updateDraft({ reps: draft.reps - 1 })}
                className="inline-grid size-13 min-h-13 min-w-13 shrink-0 place-items-center rounded-full bg-surface-raised text-fg active:scale-95"
              >
                <Minus className="size-5" aria-hidden="true" />
              </button>
              <input
                id="reps-input"
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                value={draft.reps}
                onChange={(e) => updateDraft({ reps: Number(e.target.value) || 1 })}
                className="w-full bg-transparent text-center tabular-nums text-[length:var(--font-title-size)] font-bold text-fg focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase reps"
                onClick={() => updateDraft({ reps: draft.reps + 1 })}
                className="inline-grid size-13 min-h-13 min-w-13 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent-text active:scale-95"
              >
                <Plus className="size-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* One Main Action Button */}
      <footer className="pt-2">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={isPending}
          onClick={handleDoneSet}
          className="min-h-14"
        >
          <span>Done</span>
        </Button>
      </footer>

      {/* Rest Timer Bottom Sheet */}
      <Sheet open={restOpen} onClose={() => setRestOpen(false)} title="Rest">
        <div className="flex flex-col items-center space-y-6 py-2">
          <Ring
            value={restLeft}
            max={Math.max(1, restTotal)}
            label="Remaining"
            centerValue={formatClock(restLeft)}
            tone="accent"
            size={148}
          />
          <div className="flex w-full items-center gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setRestLeft((prev) => Math.max(0, prev - 15))}
            >
              -15s
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                setRestLeft((prev) => prev + 15);
                setRestTotal((prev) => Math.max(prev, restLeft + 15));
              }}
            >
              +15s
            </Button>
            <Button variant="primary" className="flex-1" onClick={() => setRestOpen(false)}>
              Skip
            </Button>
          </div>
        </div>
      </Sheet>

      {/* Undo Logged Set Dialog */}
      <Dialog
        open={Boolean(selectedLoggedSet)}
        onClose={() => setSelectedLoggedSet(null)}
        title={`Remove Set ${selectedLoggedSet?.setIndex ?? ""}?`}
        description={
          selectedLoggedSet
            ? `${selectedLoggedSet.weightKg} kg × ${selectedLoggedSet.reps} reps`
            : undefined
        }
        tone="danger"
        confirmLabel="Remove"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (selectedLoggedSet) handleUndoSet(selectedLoggedSet);
        }}
      />

      {/* Swap Exercise Sheet */}
      <Sheet open={swapOpen} onClose={() => setSwapOpen(false)} title="Swap">
        {swapOptions.length > 0 ? (
          <ListGroup>
            {swapOptions.slice(0, 8).map((opt) => (
              <ListRow
                key={opt.id}
                title={opt.name}
                subtitle={opt.equipment}
                chevron
                onClick={() => handleSwap(opt)}
              />
            ))}
          </ListGroup>
        ) : (
          <p className="text-[length:var(--font-body-size)] text-fg-secondary">
            No matching alternatives found.
          </p>
        )}
      </Sheet>

      {/* Add Exercise Sheet */}
      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title="Add Exercise">
        <div className="space-y-4">
          <Input
            placeholder="Search movement"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            trailing={<Search className="size-4" aria-hidden="true" />}
          />
          <div className="max-h-72 overflow-y-auto">
            <ListGroup>
              {addOptions.map((ex) => (
                <ListRow
                  key={ex.id}
                  title={ex.name}
                  subtitle={`${ex.primaryMuscle} · ${ex.equipment}`}
                  trailing={<Plus className="size-4 text-accent-text" aria-hidden="true" />}
                  onClick={() => handleAddExercise(ex)}
                />
              ))}
            </ListGroup>
          </div>
        </div>
      </Sheet>

      {/* Finish Session Dialog */}
      <Dialog
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        title="Finish Workout?"
        description="Save completed sets and update your training streak."
        confirmLabel="Finish"
        cancelLabel="Keep Training"
        onConfirm={() => {
          const fd = new FormData();
          fd.set("workoutId", workout.id);
          fd.set("notes", finishNotes);
          startTransition(async () => {
            await finishWorkout(fd);
          });
        }}
        loading={isPending}
      >
        <Input
          label="Note"
          placeholder="Optional session note"
          value={finishNotes}
          onChange={(e) => setFinishNotes(e.target.value)}
        />
      </Dialog>

      <Toast
        message={toast?.message ?? null}
        tone={toast?.tone ?? "neutral"}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
