"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  ChevronDown,
  Copy,
  Download,
  Dumbbell,
  Folder,
  Moon,
  Play,
  Plus,
  Printer,
  Search,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import { cn, titleCase } from "@/lib/utils";
import {
  BUILTIN_PROGRAMS,
  DEFAULT_PLAN_STATE,
  applyBuiltinProgramToPlan,
  applyCuratedTemplateToPlan,
  getAllCuratedTemplates,
  loadPlanState,
  resolvePlanStateConflict,
  savePlanState,
  syncPlanStateToServer,
  type PlanRoutine,
  type PlanScheduleState,
} from "@/lib/plan-store";
import {
  CATALOG_BY_ID,
  FULL_EXERCISE_CATALOG,
  computeRoutineMuscleLoad,
  type CuratedTemplateRoutine,
} from "@/lib/opengym-catalog";
import { startRoutineWorkout } from "@/app/actions";
import { DualMiniBodyMap, MUSCLE_METADATA } from "@/components/body-map";
import {
  Button,
  ButtonLink,
  IconButton,
  Input,
  ListGroup,
  ListRow,
  SegmentedControl,
  Sheet,
  Toast,
} from "@/components/ui";

const WEEK_ORDER = [
  { dow: 1, short: "Mo", full: "Monday" },
  { dow: 2, short: "Tu", full: "Tuesday" },
  { dow: 3, short: "We", full: "Wednesday" },
  { dow: 4, short: "Th", full: "Thursday" },
  { dow: 5, short: "Fr", full: "Friday" },
  { dow: 6, short: "Sa", full: "Saturday" },
  { dow: 0, short: "Su", full: "Sunday" },
];

export function PlansOsClient({
  userId,
  slugToId,
  activeWorkoutId,
  weeklySetsCount,
  initialPlan,
  serverUpdatedAt = 0,
}: {
  userId: string;
  slugToId: [string, string][];
  activeWorkoutId: string | null;
  weeklySetsCount: number;
  initialPlan?: PlanScheduleState;
  serverUpdatedAt?: number;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  const [tab, setTab] = useState<"schedule" | "routines" | "programmes">("schedule");
  const [plan, setPlan] = useState<PlanScheduleState>(initialPlan ?? DEFAULT_PLAN_STATE);
  const [todayDow, setTodayDow] = useState(1);

  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [editingLoop, setEditingLoop] = useState(false);
  const [editingRoutines, setEditingRoutines] = useState(false);
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(null);
  const [addingExerciseToRoutine, setAddingExerciseToRoutine] = useState<string | null>(null);
  const [exQuery, setExQuery] = useState("");
  const [addingToLoopOpen, setAddingToLoopOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [goalFilter, setGoalFilter] = useState<string>("all");
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const [undoSnap, setUndoSnap] = useState<{ label: string; state: PlanScheduleState } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const cached = loadPlanState(userId);
    const resolved = resolvePlanStateConflict(
      cached,
      cached.updatedAt ?? 0,
      initialPlan ?? null,
      serverUpdatedAt,
    );
    setPlan(resolved);
    savePlanState(userId, resolved);
    setTodayDow(new Date().getDay());
  }, [initialPlan, serverUpdatedAt, userId]);

  const slugMap = useMemo(() => new Map(slugToId), [slugToId]);
  const allTemplates = useMemo(() => getAllCuratedTemplates(), []);

  const updatePlan = (
    updater: (prev: PlanScheduleState) => PlanScheduleState,
    undoLabel?: string,
  ) => {
    setPlan((prev) => {
      if (undoLabel) setUndoSnap({ label: undoLabel, state: prev });
      const next = { ...updater(prev), updatedAt: Date.now() };
      savePlanState(userId, next);
      void syncPlanStateToServer(userId, next).then((resolved) => {
        if (resolved && resolved.updatedAt && resolved.updatedAt > (next.updatedAt ?? 0)) {
          setPlan(resolved);
        }
      });
      return next;
    });
  };

  const handleStartRoutine = (routines: PlanRoutine[]) => {
    if (activeWorkoutId) {
      router.push(`/app/train/${activeWorkoutId}`);
      return;
    }
    const slots = routines.flatMap((r) => r.slots);
    const title = routines.map((r) => r.name).join(" + ") || "Training Session";
    startTransition(async () => {
      const res = await startRoutineWorkout({
        name: title,
        focus: routines[0]?.folder ?? "Strength",
        routineId: routines[0]?.id,
        slots,
      });
      if (res.ok) router.push(`/app/train/${res.workoutId}`);
    });
  };

  const routineMap = useMemo(
    () => new Map(plan.routines.map((r) => [r.id, r])),
    [plan.routines],
  );

  const weekdaysForRoutine = (rid: string) =>
    WEEK_ORDER.filter((w) => (plan.week[w.dow] ?? []).includes(rid)).map((w) => w.short);

  const selectedRoutine = selectedRoutineId ? routineMap.get(selectedRoutineId) ?? null : null;

  const groupedRoutines = useMemo(() => {
    const favs = plan.routines.filter((r) => r.favourite);
    const nonFavs = plan.routines.filter((r) => !r.favourite);
    const byFolder = new Map<string, PlanRoutine[]>();
    for (const r of nonFavs) {
      const f = r.folder || "Custom Routines";
      const arr = byFolder.get(f) ?? [];
      arr.push(r);
      byFolder.set(f, arr);
    }
    return { favs, folders: [...byFolder.entries()] };
  }, [plan.routines]);

  const handleCreateRoutine = () => {
    const newR: PlanRoutine = {
      id: `rt-${Date.now().toString(36)}`,
      name: "New routine",
      folder: "Custom Routines",
      glyph: "barbell",
      color: "#0A84FF",
      favourite: false,
      progression: "double",
      slots: [
        {
          exerciseId: "ex-bench-press",
          sets: 3,
          repsMin: 8,
          repsMax: 10,
          restSec: 120,
          rpeTarget: 8,
          progression: "double",
        },
      ],
    };
    updatePlan((p) => ({ ...p, routines: [newR, ...p.routines] }));
    setTab("routines");
    setSelectedRoutineId(newR.id);
  };

  const handleExportPlan = () => {
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "forge-plan.json";
    a.click();
    URL.revokeObjectURL(url);
    setOptionsOpen(false);
    setToastMsg("Exported plan JSON");
  };

  const handleImportPlan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text()) as PlanScheduleState;
      if (!Array.isArray(parsed.routines)) throw new Error("Invalid file");
      updatePlan(() => parsed, "Imported plan");
      setOptionsOpen(false);
      setToastMsg(`Imported ${parsed.routines.length} routines`);
    } catch {
      setToastMsg("Invalid plan JSON file");
    }
  };

  const pickerMatches = useMemo(() => {
    const ql = exQuery.trim().toLowerCase();
    const list = ql
      ? FULL_EXERCISE_CATALOG.filter(
          (e) =>
            e.name.toLowerCase().includes(ql) ||
            e.primaryMuscle.toLowerCase().includes(ql) ||
            e.equipment.toLowerCase().includes(ql),
        )
      : FULL_EXERCISE_CATALOG.slice(0, 60);
    return list.slice(0, 35);
  }, [exQuery]);

  const weeklyPlannedCount = useMemo(
    () => WEEK_ORDER.filter((d) => (plan.week[d.dow] ?? []).length > 0).length,
    [plan.week],
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[var(--font-large-title-size)] font-bold leading-[var(--font-large-title-leading)] tracking-[var(--font-large-title-tracking)] text-[var(--token-text)]">
            Programs
          </h1>
          <p className="mt-1 text-[15px] text-[var(--token-text-secondary)]">
            {plan.scheduleMode === "rotation" ? "Rotation loop" : "Weekly split"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ButtonLink href="/app/coach" variant="secondary" size="md">
            <Sparkles className="size-4" aria-hidden="true" />
            Coach
          </ButtonLink>
          <IconButton
            type="button"
            variant="surface"
            aria-label="Plan options"
            onClick={() => setOptionsOpen(true)}
          >
            <Share2 className="size-4" aria-hidden="true" />
          </IconButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleImportPlan}
          />
        </div>
      </header>

      <SegmentedControl
        label="Programs section"
        value={tab}
        onChange={(v) => setTab(v as typeof tab)}
        options={[
          { value: "schedule", label: "Schedule" },
          { value: "routines", label: `Routines (${plan.routines.length})` },
          { value: "programmes", label: "Templates" },
        ]}
      />

      {/* SCHEDULE TAB */}
      {tab === "schedule" && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] bg-[var(--token-surface)] p-4 shadow-[var(--shadow-card)]">
            <div>
              <p className="text-[17px] font-semibold text-[var(--token-text)]">
                Mode
              </p>
              <p className="text-[13px] text-[var(--token-text-secondary)]">
                {plan.scheduleMode === "rotation"
                  ? "Next routine waits until you train it"
                  : "Fixed weekdays"}
              </p>
            </div>
            <SegmentedControl
              label="Schedule mode"
              value={plan.scheduleMode}
              onChange={(v) =>
                updatePlan((p) => ({ ...p, scheduleMode: v as "week" | "rotation" }))
              }
              options={[
                { value: "week", label: "Week" },
                { value: "rotation", label: "Rotation" },
              ]}
            />
          </div>

          {plan.scheduleMode === "week" ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-semibold text-[var(--token-text)]">
                  This Week
                </h2>
                <span className="text-[13px] text-[var(--token-text-secondary)] tabular-nums">
                  {weeklyPlannedCount} days
                </span>
              </div>

              <ListGroup>
                {WEEK_ORDER.map((w) => {
                  const ids = plan.week[w.dow] ?? [];
                  const dayRoutines = ids
                    .map((id) => routineMap.get(id))
                    .filter((r): r is PlanRoutine => Boolean(r));
                  const isToday = todayDow === w.dow;
                  const load = computeRoutineMuscleLoad(
                    dayRoutines.flatMap((r) => r.slots.map((s) => s.exerciseId)),
                  );
                  const totalEx = dayRoutines.reduce((a, r) => a + r.slots.length, 0);

                  return (
                    <div key={w.dow} className="flex items-center gap-2 pr-3">
                      <div className="min-w-0 flex-1">
                        <ListRow
                          leading={
                            <span
                              className={cn(
                                "grid size-9 place-items-center rounded-[var(--radius-sm)] text-[14px] font-semibold",
                                isToday
                                  ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                                  : "bg-[var(--token-surface-raised)] text-[var(--token-text-secondary)]",
                              )}
                            >
                              {w.short}
                            </span>
                          }
                          title={
                            dayRoutines.length
                              ? dayRoutines.map((r) => r.name).join(" + ")
                              : "Rest"
                          }
                          subtitle={
                            dayRoutines.length ? `${totalEx} exercises` : "Tap to assign"
                          }
                          trailing={
                            dayRoutines.length > 0 ? (
                              <DualMiniBodyMap load={load} heightClass="h-8" />
                            ) : undefined
                          }
                          onClick={() => setEditingDay(w.dow)}
                          chevron={dayRoutines.length === 0}
                        />
                      </div>
                      {dayRoutines.length > 0 && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="md"
                          disabled={pending}
                          onClick={() => handleStartRoutine(dayRoutines)}
                        >
                          Start
                        </Button>
                      )}
                    </div>
                  );
                })}
              </ListGroup>
            </section>
          ) : (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-semibold text-[var(--token-text)]">
                  Loop ({plan.rotation.length})
                </h2>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => setEditingLoop((v) => !v)}
                  >
                    {editingLoop ? "Done" : "Edit"}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={() => setAddingToLoopOpen(true)}
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    Add
                  </Button>
                </div>
              </div>

              <ListGroup>
                {plan.rotation.map((item, idx) => {
                  const isRest = item === "rest";
                  const r = isRest ? null : routineMap.get(item);
                  const state =
                    idx < plan.rotationIndex
                      ? "done"
                      : idx === plan.rotationIndex
                        ? "next"
                        : "later";
                  const load = r
                    ? computeRoutineMuscleLoad(r.slots.map((s) => s.exerciseId))
                    : undefined;

                  return (
                    <ListRow
                      key={`${item}-${idx}`}
                      leading={
                        <span
                          className={cn(
                            "grid size-8 place-items-center rounded-full text-[13px] font-semibold tabular-nums",
                            state === "done"
                              ? "bg-[var(--token-success)]/15 text-[var(--token-success)]"
                              : state === "next"
                                ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                                : "bg-[var(--token-surface-raised)] text-[var(--token-text-secondary)]",
                          )}
                        >
                          {state === "done" ? <Check className="size-4" /> : idx + 1}
                        </span>
                      }
                      title={isRest ? "Rest" : (r?.name ?? item)}
                      subtitle={
                        state === "next"
                          ? "Up next"
                          : state === "done"
                            ? "Completed"
                            : isRest
                              ? "Recovery"
                              : `${r?.slots.length ?? 0} exercises`
                      }
                      trailing={
                        editingLoop ? (
                          <div className="flex items-center gap-1">
                            <IconButton
                              type="button"
                              variant="ghost"
                              aria-label="Move up"
                              disabled={idx === 0}
                              onClick={() =>
                                updatePlan((p) => {
                                  const arr = [...p.rotation];
                                  [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                  return { ...p, rotation: arr };
                                })
                              }
                            >
                              <ArrowUp className="size-4" aria-hidden="true" />
                            </IconButton>
                            <IconButton
                              type="button"
                              variant="ghost"
                              aria-label="Move down"
                              disabled={idx === plan.rotation.length - 1}
                              onClick={() =>
                                updatePlan((p) => {
                                  const arr = [...p.rotation];
                                  [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                                  return { ...p, rotation: arr };
                                })
                              }
                            >
                              <ArrowDown className="size-4" aria-hidden="true" />
                            </IconButton>
                            <IconButton
                              type="button"
                              variant="ghost"
                              aria-label="Remove"
                              onClick={() =>
                                updatePlan(
                                  (p) => ({
                                    ...p,
                                    rotation: p.rotation.filter((_, i) => i !== idx),
                                  }),
                                  "Removed step",
                                )
                              }
                            >
                              <Trash2
                                className="size-4 text-[var(--token-danger)]"
                                aria-hidden="true"
                              />
                            </IconButton>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {load && <DualMiniBodyMap load={load} heightClass="h-8" />}
                            {r && state === "next" && (
                              <Button
                                type="button"
                                variant="primary"
                                size="md"
                                disabled={pending}
                                onClick={() => handleStartRoutine([r])}
                              >
                                Start
                              </Button>
                            )}
                          </div>
                        )
                      }
                    />
                  );
                })}
              </ListGroup>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() =>
                    updatePlan((p) => ({
                      ...p,
                      rotationIndex: (p.rotationIndex + 1) % Math.max(1, p.rotation.length),
                    }))
                  }
                >
                  Advance Step
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => updatePlan((p) => ({ ...p, rotationIndex: 0 }))}
                >
                  Reset Loop
                </Button>
              </div>
            </section>
          )}

          <ListGroup>
            <ListRow
              leading={<BarChart3 className="size-5 text-[var(--token-accent)]" aria-hidden="true" />}
              title="Weekly Volume"
              subtitle={`${weeklySetsCount} sets this week`}
              href="/app/progress"
              chevron
            />
          </ListGroup>
        </div>
      )}

      {/* ROUTINES TAB */}
      {tab === "routines" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setEditingRoutines((v) => !v)}
            >
              {editingRoutines ? "Done" : "Edit"}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleCreateRoutine}
            >
              <Plus className="size-4" aria-hidden="true" />
              New
            </Button>
          </div>

          {groupedRoutines.favs.length > 0 && (
            <section className="space-y-2">
              <h2 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--token-text-secondary)]">
                <Star
                  className="size-4 fill-[var(--token-warning)] text-[var(--token-warning)]"
                  aria-hidden="true"
                />
                Favourites
              </h2>
              <ListGroup>
                {groupedRoutines.favs.map((r) => {
                  const load = computeRoutineMuscleLoad(r.slots.map((s) => s.exerciseId));
                  const days = weekdaysForRoutine(r.id);
                  return (
                    <ListRow
                      key={r.id}
                      leading={<Dumbbell className="size-5 text-[var(--token-accent)]" aria-hidden="true" />}
                      title={r.name}
                      subtitle={`${r.slots.length} exercises${days.length ? ` · ${days.join(", ")}` : ""}`}
                      onClick={editingRoutines ? undefined : () => setSelectedRoutineId(r.id)}
                      chevron={!editingRoutines}
                      trailing={
                        editingRoutines ? (
                          <div className="flex items-center gap-1">
                            <IconButton
                              type="button"
                              variant="ghost"
                              aria-label={`Duplicate ${r.name}`}
                              onClick={() => {
                                const copy: PlanRoutine = {
                                  ...r,
                                  id: `rt-${Date.now().toString(36)}`,
                                  name: `${r.name} Copy`,
                                  favourite: false,
                                };
                                updatePlan((p) => ({ ...p, routines: [...p.routines, copy] }));
                                setToastMsg(`Duplicated "${r.name}"`);
                              }}
                            >
                              <Copy className="size-4" aria-hidden="true" />
                            </IconButton>
                            <IconButton
                              type="button"
                              variant="ghost"
                              aria-label={`Delete ${r.name}`}
                              onClick={() =>
                                updatePlan(
                                  (p) => ({
                                    ...p,
                                    routines: p.routines.filter((x) => x.id !== r.id),
                                  }),
                                  `Deleted "${r.name}"`,
                                )
                              }
                            >
                              <Trash2
                                className="size-4 text-[var(--token-danger)]"
                                aria-hidden="true"
                              />
                            </IconButton>
                          </div>
                        ) : (
                          <DualMiniBodyMap load={load} heightClass="h-8" />
                        )
                      }
                    />
                  );
                })}
              </ListGroup>
            </section>
          )}

          {groupedRoutines.folders.map(([folderName, list]) => {
            const isOpen = openFolders[folderName] ?? true;
            return (
              <section key={folderName} className="space-y-2">
                <button
                  type="button"
                  onClick={() => setOpenFolders((o) => ({ ...o, [folderName]: !isOpen }))}
                  className="flex min-h-[44px] w-full items-center gap-2 text-left text-[15px] font-semibold text-[var(--token-text-secondary)] hover:text-[var(--token-text)]"
                >
                  <Folder className="size-4 text-[var(--token-accent)]" aria-hidden="true" />
                  <span className="flex-1">{folderName}</span>
                  <span className="text-[13px] tabular-nums">{list.length}</span>
                  <ChevronDown
                    className={cn("size-4 transition-transform", !isOpen && "-rotate-90")}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <ListGroup>
                    {list.map((r) => {
                      const load = computeRoutineMuscleLoad(r.slots.map((s) => s.exerciseId));
                      const days = weekdaysForRoutine(r.id);
                      return (
                        <ListRow
                          key={r.id}
                          leading={<Dumbbell className="size-5 text-[var(--token-accent)]" aria-hidden="true" />}
                          title={r.name}
                          subtitle={`${r.slots.length} exercises${days.length ? ` · ${days.join(", ")}` : ""}`}
                          onClick={
                            editingRoutines ? undefined : () => setSelectedRoutineId(r.id)
                          }
                          chevron={!editingRoutines}
                          trailing={
                            editingRoutines ? (
                              <div className="flex items-center gap-1">
                                <IconButton
                                  type="button"
                                  variant="ghost"
                                  aria-label={`Duplicate ${r.name}`}
                                  onClick={() => {
                                    const copy: PlanRoutine = {
                                      ...r,
                                      id: `rt-${Date.now().toString(36)}`,
                                      name: `${r.name} Copy`,
                                    };
                                    updatePlan((p) => ({ ...p, routines: [...p.routines, copy] }));
                                    setToastMsg(`Duplicated "${r.name}"`);
                                  }}
                                >
                                  <Copy className="size-4" aria-hidden="true" />
                                </IconButton>
                                <IconButton
                                  type="button"
                                  variant="ghost"
                                  aria-label={`Delete ${r.name}`}
                                  onClick={() =>
                                    updatePlan(
                                      (p) => ({
                                        ...p,
                                        routines: p.routines.filter((x) => x.id !== r.id),
                                      }),
                                      `Deleted "${r.name}"`,
                                    )
                                  }
                                >
                                  <Trash2
                                    className="size-4 text-[var(--token-danger)]"
                                    aria-hidden="true"
                                  />
                                </IconButton>
                              </div>
                            ) : (
                              <DualMiniBodyMap load={load} heightClass="h-8" />
                            )
                          }
                        />
                      );
                    })}
                  </ListGroup>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* TEMPLATES TAB */}
      {tab === "programmes" && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-1.5">
            {["all", "hypertrophy", "strength", "athletic", "bodyweight"].map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={goalFilter === g}
                onClick={() => setGoalFilter(g)}
                className={cn(
                  "min-h-[44px] rounded-full px-4 text-[13px] font-medium transition-colors",
                  goalFilter === g
                    ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                    : "bg-[var(--token-surface)] text-[var(--token-text-secondary)]",
                )}
              >
                {titleCase(g)}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {allTemplates
              .filter((t) => goalFilter === "all" || t.goal === goalFilter)
              .map((tmpl: CuratedTemplateRoutine) => {
                const isActive = plan.activeProgrammeId === tmpl.id;
                const load = computeRoutineMuscleLoad(
                  tmpl.sessions.flatMap((s) => s.exercises.map((e) => e.exerciseId)),
                );
                return (
                  <div
                    key={tmpl.id}
                    className="flex flex-col rounded-[var(--radius-card)] bg-[var(--token-surface)] p-5 shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] text-[var(--token-text-secondary)]">
                          {tmpl.daysPerWeek}d/wk · {tmpl.level}
                        </p>
                        <h3 className="mt-1 text-[22px] font-semibold tracking-[var(--font-title2-tracking)] text-[var(--token-text)]">
                          {tmpl.name}
                        </h3>
                      </div>
                      <DualMiniBodyMap load={load} heightClass="h-9" />
                    </div>

                    <p className="mt-2 line-clamp-2 text-[15px] text-[var(--token-text-secondary)]">
                      {tmpl.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {tmpl.sessions.slice(0, 4).map((s) => (
                        <span
                          key={s.key}
                          className="rounded-full bg-[var(--token-surface-raised)] px-3 py-1 text-[12px] text-[var(--token-text)]"
                        >
                          {s.name}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-4">
                      <span className="text-[13px] text-[var(--token-text-secondary)] tabular-nums">
                        {tmpl.durationMin} min
                      </span>
                      <Button
                        type="button"
                        variant={isActive ? "secondary" : "primary"}
                        size="md"
                        onClick={() => {
                          updatePlan(
                            (p) => applyCuratedTemplateToPlan(p, tmpl),
                            `Switched to ${tmpl.name}`,
                          );
                          setTab("schedule");
                          setToastMsg(`Applied "${tmpl.name}"`);
                        }}
                      >
                        {isActive ? "Active" : "Apply"}
                      </Button>
                    </div>
                  </div>
                );
              })}

            {BUILTIN_PROGRAMS.filter(
              (p) => goalFilter === "all" || p.goal === goalFilter,
            ).map((prog) => {
              const isActive = plan.activeProgrammeId === prog.id;
              return (
                <div
                  key={prog.id}
                  className="flex flex-col rounded-[var(--radius-card)] bg-[var(--token-surface)] p-5 shadow-[var(--shadow-card)]"
                >
                  <div>
                    <p className="text-[13px] text-[var(--token-text-secondary)] tabular-nums">
                      {prog.weeks} weeks · {prog.daysPerWeek}d/wk
                    </p>
                    <h3 className="mt-1 text-[22px] font-semibold tracking-[var(--font-title2-tracking)] text-[var(--token-text)]">
                      {prog.name}
                    </h3>
                    <p className="mt-0.5 text-[13px] text-[var(--token-accent-text)]">
                      {prog.subtitle}
                    </p>
                  </div>

                  <p className="mt-2 line-clamp-2 text-[15px] text-[var(--token-text-secondary)]">
                    {prog.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {prog.days.slice(0, 3).map((d) => (
                      <span
                        key={d.id}
                        className="rounded-full bg-[var(--token-surface-raised)] px-3 py-1 text-[12px] text-[var(--token-text)]"
                      >
                        {d.name}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="truncate text-[13px] text-[var(--token-text-secondary)] max-w-[180px]">
                      {prog.level}
                    </span>
                    <Button
                      type="button"
                      variant={isActive ? "secondary" : "primary"}
                      size="md"
                      onClick={() => {
                        updatePlan(
                          (p) => applyBuiltinProgramToPlan(p, prog, slugMap),
                          `Switched to ${prog.name}`,
                        );
                        setTab("schedule");
                        setToastMsg(`Applied "${prog.name}"`);
                      }}
                    >
                      {isActive ? "Active" : "Apply"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Undo Bar */}
      {undoSnap && (
        <div className="fixed bottom-24 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-3 rounded-full bg-[var(--token-surface-raised)] px-4 py-2 text-[13px] font-medium text-[var(--token-text)] shadow-[var(--shadow-card)] md:bottom-8">
          <span>{undoSnap.label}</span>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              const restore = { ...undoSnap.state, updatedAt: Date.now() };
              void syncPlanStateToServer(userId, restore);
              setPlan(restore);
              setUndoSnap(null);
            }}
          >
            <Undo2 className="size-3.5" aria-hidden="true" />
            Undo
          </Button>
        </div>
      )}

      {/* Plan Options Sheet */}
      <Sheet
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        title="Plan Options"
      >
        <ListGroup>
          <ListRow
            leading={<Download className="size-4" aria-hidden="true" />}
            title="Export JSON"
            onClick={handleExportPlan}
          />
          <ListRow
            leading={<Upload className="size-4" aria-hidden="true" />}
            title="Import JSON"
            onClick={() => fileRef.current?.click()}
          />
          <ListRow
            leading={<Printer className="size-4" aria-hidden="true" />}
            title="Print"
            onClick={() => {
              setOptionsOpen(false);
              window.print();
            }}
          />
        </ListGroup>
      </Sheet>

      {/* Weekday Assignment Sheet */}
      <Sheet
        open={editingDay !== null}
        onClose={() => setEditingDay(null)}
        title={WEEK_ORDER.find((w) => w.dow === editingDay)?.full ?? "Day"}
      >
        {editingDay !== null && (
          <div className="space-y-4">
            <ListGroup className="max-h-[55vh] overflow-y-auto">
              <ListRow
                leading={<Moon className="size-4" aria-hidden="true" />}
                title="Rest"
                subtitle="Recovery"
                trailing={
                  (plan.week[editingDay] ?? []).length === 0 ? (
                    <Check className="size-4 text-[var(--token-accent)]" aria-hidden="true" />
                  ) : undefined
                }
                onClick={() => {
                  updatePlan((p) => ({ ...p, week: { ...p.week, [editingDay]: [] } }));
                  setEditingDay(null);
                }}
              />
              {plan.routines.map((r) => {
                const assigned = (plan.week[editingDay] ?? []).includes(r.id);
                return (
                  <ListRow
                    key={r.id}
                    leading={<Dumbbell className="size-4 text-[var(--token-accent)]" aria-hidden="true" />}
                    title={r.name}
                    subtitle={`${r.slots.length} exercises`}
                    trailing={
                      assigned ? (
                        <Check className="size-4 text-[var(--token-accent)]" aria-hidden="true" />
                      ) : undefined
                    }
                    onClick={() =>
                      updatePlan((p) => {
                        const cur = p.week[editingDay] ?? [];
                        const next = assigned
                          ? cur.filter((x) => x !== r.id)
                          : [...cur, r.id];
                        return { ...p, week: { ...p.week, [editingDay]: next } };
                      })
                    }
                  />
                );
              })}
            </ListGroup>

            <div className="flex gap-2.5">
              {(plan.week[editingDay] ?? []).length > 0 && (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="flex-1"
                  disabled={pending}
                  onClick={() => {
                    const dr = (plan.week[editingDay] ?? [])
                      .map((id) => routineMap.get(id))
                      .filter((r): r is PlanRoutine => Boolean(r));
                    setEditingDay(null);
                    handleStartRoutine(dr);
                  }}
                >
                  <Play className="size-4 fill-current" aria-hidden="true" />
                  Start
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                size="lg"
                className="flex-1"
                onClick={() => setEditingDay(null)}
              >
                Done
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      {/* Add to Loop Sheet */}
      <Sheet
        open={addingToLoopOpen}
        onClose={() => setAddingToLoopOpen(false)}
        title="Add to Loop"
      >
        <ListGroup className="max-h-[55vh] overflow-y-auto">
          <ListRow
            leading={<Moon className="size-4" aria-hidden="true" />}
            title="Rest"
            onClick={() => {
              updatePlan((p) => ({ ...p, rotation: [...p.rotation, "rest"] }));
              setAddingToLoopOpen(false);
            }}
            trailing={<Plus className="size-4 text-[var(--token-accent)]" aria-hidden="true" />}
          />
          {plan.routines.map((r) => (
            <ListRow
              key={r.id}
              leading={<Dumbbell className="size-4 text-[var(--token-accent)]" aria-hidden="true" />}
              title={r.name}
              subtitle={`${r.slots.length} exercises`}
              onClick={() => {
                updatePlan((p) => ({ ...p, rotation: [...p.rotation, r.id] }));
                setAddingToLoopOpen(false);
              }}
              trailing={<Plus className="size-4 text-[var(--token-accent)]" aria-hidden="true" />}
            />
          ))}
        </ListGroup>
      </Sheet>

      {/* Routine Editor Sheet */}
      <Sheet
        open={selectedRoutine !== null}
        onClose={() => setSelectedRoutineId(null)}
        title={selectedRoutine?.name ?? "Routine"}
      >
        {selectedRoutine && (
          <div className="space-y-4">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="Routine name"
                  value={selectedRoutine.name}
                  onChange={(e) => {
                    const v = e.target.value;
                    updatePlan((p) => ({
                      ...p,
                      routines: p.routines.map((x) =>
                        x.id === selectedRoutine.id ? { ...x, name: v } : x,
                      ),
                    }));
                  }}
                />
              </div>
              <IconButton
                type="button"
                variant="surface"
                aria-label="Toggle favourite"
                onClick={() =>
                  updatePlan((p) => ({
                    ...p,
                    routines: p.routines.map((x) =>
                      x.id === selectedRoutine.id
                        ? { ...x, favourite: !x.favourite }
                        : x,
                    ),
                  }))
                }
              >
                <Star
                  className={cn(
                    "size-4",
                    selectedRoutine.favourite
                      ? "fill-[var(--token-warning)] text-[var(--token-warning)]"
                      : "text-[var(--token-text-secondary)]",
                  )}
                  aria-hidden="true"
                />
              </IconButton>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <select
                aria-label="Folder"
                value={selectedRoutine.folder}
                onChange={(e) => {
                  const f = e.target.value;
                  updatePlan((p) => ({
                    ...p,
                    routines: p.routines.map((x) =>
                      x.id === selectedRoutine.id ? { ...x, folder: f } : x,
                    ),
                  }));
                }}
                className="h-11 rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] px-3 text-[13px] text-[var(--token-text)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
              >
                <option>Hypertrophy &amp; Aesthetics</option>
                <option>Strength &amp; Powerlifting</option>
                <option>Athletic &amp; Bodyweight</option>
                <option>Custom Routines</option>
              </select>
              <select
                aria-label="Progression"
                value={selectedRoutine.progression}
                onChange={(e) => {
                  const pr = e.target.value as PlanRoutine["progression"];
                  updatePlan((p) => ({
                    ...p,
                    routines: p.routines.map((x) =>
                      x.id === selectedRoutine.id ? { ...x, progression: pr } : x,
                    ),
                  }));
                }}
                className="h-11 rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] px-3 text-[13px] text-[var(--token-accent-text)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
              >
                <option value="double">Double progression</option>
                <option value="linear">Linear progression</option>
                <option value="rpe">RPE autoregulated</option>
                <option value="ladder">Skill ladder</option>
              </select>
            </div>

            <ListGroup>
              {selectedRoutine.slots.map((slot, sIdx) => {
                const ex = CATALOG_BY_ID.get(slot.exerciseId);
                return (
                  <div
                    key={`${slot.exerciseId}-${sIdx}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                  >
                    <div className="min-w-[140px] flex-1">
                      <p className="text-[15px] font-medium text-[var(--token-text)]">
                        {ex?.name ?? slot.exerciseId}
                      </p>
                      <p className="text-[13px] text-[var(--token-text-secondary)]">
                        {MUSCLE_METADATA[ex?.primaryMuscle ?? "chest"]?.name ??
                          titleCase(ex?.primaryMuscle ?? "chest")}{" "}
                        · {titleCase(ex?.equipment ?? "barbell")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-[13px] tabular-nums">
                      <input
                        type="number"
                        min={1}
                        max={12}
                        aria-label={`Sets for ${ex?.name ?? slot.exerciseId}`}
                        value={slot.sets}
                        onChange={(e) => {
                          const n = Math.max(1, Number(e.target.value) || 3);
                          updatePlan((p) => ({
                            ...p,
                            routines: p.routines.map((r) =>
                              r.id === selectedRoutine.id
                                ? {
                                    ...r,
                                    slots: r.slots.map((sl, i) =>
                                      i === sIdx ? { ...sl, sets: n } : sl,
                                    ),
                                  }
                                : r,
                            ),
                          }));
                        }}
                        className="h-10 w-12 rounded-[var(--radius-sm)] bg-[var(--token-surface-raised)] text-center text-[var(--token-text)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
                      />
                      <span className="text-[var(--token-text-secondary)]">×</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        aria-label={`Reps for ${ex?.name ?? slot.exerciseId}`}
                        value={slot.repsMax}
                        onChange={(e) => {
                          const n = Math.max(1, Number(e.target.value) || 10);
                          updatePlan((p) => ({
                            ...p,
                            routines: p.routines.map((r) =>
                              r.id === selectedRoutine.id
                                ? {
                                    ...r,
                                    slots: r.slots.map((sl, i) =>
                                      i === sIdx
                                        ? {
                                            ...sl,
                                            repsMin: Math.max(1, n - 2),
                                            repsMax: n,
                                          }
                                        : sl,
                                    ),
                                  }
                                : r,
                            ),
                          }));
                        }}
                        className="h-10 w-12 rounded-[var(--radius-sm)] bg-[var(--token-surface-raised)] text-center text-[var(--token-text)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
                      />
                      <IconButton
                        type="button"
                        variant="ghost"
                        aria-label="Remove exercise"
                        onClick={() =>
                          updatePlan((p) => ({
                            ...p,
                            routines: p.routines.map((r) =>
                              r.id === selectedRoutine.id
                                ? {
                                    ...r,
                                    slots: r.slots.filter((_, i) => i !== sIdx),
                                  }
                                : r,
                            ),
                          }))
                        }
                      >
                        <Trash2
                          className="size-4 text-[var(--token-danger)]"
                          aria-hidden="true"
                        />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </ListGroup>

            <Button
              type="button"
              variant="secondary"
              size="md"
              fullWidth
              onClick={() => {
                setExQuery("");
                setAddingExerciseToRoutine(selectedRoutine.id);
              }}
            >
              <Plus className="size-4" aria-hidden="true" />
              Add Exercise ({FULL_EXERCISE_CATALOG.length.toLocaleString()})
            </Button>

            <div className="flex gap-2.5">
              <Button
                type="button"
                variant="primary"
                size="lg"
                className="flex-1"
                disabled={pending || selectedRoutine.slots.length === 0}
                onClick={() => handleStartRoutine([selectedRoutine])}
              >
                <Play className="size-4 fill-current" aria-hidden="true" />
                Start
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => setSelectedRoutineId(null)}
              >
                Done
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      {/* Add Exercise to Routine Sheet */}
      <Sheet
        open={addingExerciseToRoutine !== null}
        onClose={() => setAddingExerciseToRoutine(null)}
        title="Add Exercise"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--token-text-tertiary)]"
              aria-hidden="true"
            />
            <input
              value={exQuery}
              onChange={(e) => setExQuery(e.target.value)}
              placeholder={`Search ${FULL_EXERCISE_CATALOG.length.toLocaleString()} exercises`}
              aria-label="Search exercises"
              className="h-12 w-full rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] pl-10 pr-4 text-[15px] text-[var(--token-text)] placeholder:text-[var(--token-text-tertiary)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
            />
          </div>

          <ListGroup className="max-h-[50vh] overflow-y-auto">
            {pickerMatches.map((ex) => (
              <ListRow
                key={ex.id}
                title={ex.name}
                subtitle={`${MUSCLE_METADATA[ex.primaryMuscle]?.name ?? titleCase(ex.primaryMuscle)} · ${titleCase(ex.equipment)}`}
                trailing={<Plus className="size-4 text-[var(--token-accent)]" aria-hidden="true" />}
                onClick={() => {
                  updatePlan((p) => ({
                    ...p,
                    routines: p.routines.map((r) =>
                      r.id === addingExerciseToRoutine
                        ? {
                            ...r,
                            slots: [
                              ...r.slots,
                              {
                                exerciseId: ex.id,
                                sets: 3,
                                repsMin: 8,
                                repsMax: 12,
                                restSec: 90,
                                rpeTarget: 8,
                                progression: r.progression,
                              },
                            ],
                          }
                        : r,
                    ),
                  }));
                  setAddingExerciseToRoutine(null);
                }}
              />
            ))}
          </ListGroup>
        </div>
      </Sheet>

      <Toast
        message={undoSnap ? null : toastMsg}
        tone="success"
        onDismiss={() => setToastMsg(null)}
      />
    </div>
  );
}
