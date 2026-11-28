"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Dumbbell,
  Layers,
  LayoutGrid,
  List,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  User,
  X,
} from "lucide-react";
import { cn, titleCase } from "@/lib/utils";
import {
  FULL_EXERCISE_CATALOG,
  SKILL_LADDERS,
  type CatalogExercise,
  type SkillLadderDef,
} from "@/lib/opengym-catalog";
import {
  addExerciseToWorkout,
  saveBuiltRoutine,
  startRoutineWorkout,
} from "@/app/actions";
import { BodyMap, MUSCLE_METADATA } from "@/components/body-map";
import { ExerciseMotionDemo } from "@/components/exercise-motion";
import { ExerciseDetailSheet } from "@/components/exercise-detail-sheet";
import { SessionBuilderModal } from "@/components/session-builder-modal";
import {
  OG_MUSCLE_GROUPS,
  OG_MUSCLE_NAME,
  OG_MUSCLES,
  groupOfTerm,
  groupTerm,
  matchesTerms,
  ogMusclesOf,
  shownMuscles,
  termDisplayName,
  termsWeight,
  toggleTerm,
} from "@/lib/muscle-explorer";
import type { SessionPick } from "@/lib/session-builder";
import {
  loadAllExercisePrefs,
  saveExercisePrefs,
  type ExercisePrefs,
} from "@/lib/own-media-db";
import {
  Button,
  ButtonLink,
  EmptyState,
  IconButton,
  Input,
  ListGroup,
  ListRow,
  SegmentedControl,
  Sheet,
  Toggle,
  Toast,
} from "@/components/ui";

export type ExerciseStat = {
  pr: number | null;
  lastWeight: number | null;
  lastReps: number | null;
  target: number | null;
  totalSets: number;
  history: { label: string; value: number }[];
};

const BODYPART_CHIPS = [
  { key: "back", label: "Back" },
  { key: "cardio", label: "Cardio" },
  { key: "chest", label: "Chest" },
  { key: "full body", label: "Full Body" },
  { key: "lower arms", label: "Lower Arms" },
  { key: "lower legs", label: "Lower Legs" },
  { key: "neck", label: "Neck" },
  { key: "shoulders", label: "Shoulders" },
  { key: "upper arms", label: "Upper Arms" },
  { key: "upper legs", label: "Upper Legs" },
  { key: "waist", label: "Waist" },
];

const EXPLORER_MUSCLES = [
  { key: "chest", label: "Chest" },
  { key: "back", label: "Upper back" },
  { key: "lats", label: "Lats" },
  { key: "shoulders", label: "Shoulders" },
  { key: "biceps", label: "Biceps" },
  { key: "triceps", label: "Triceps" },
  { key: "forearms", label: "Forearms" },
  { key: "quads", label: "Quads" },
  { key: "hamstrings", label: "Hamstrings" },
  { key: "glutes", label: "Glutes" },
  { key: "calves", label: "Calves" },
  { key: "core", label: "Abs & core" },
];

const CUSTOM_EX_KEY = "forge_custom_exercises_v1";
const FAV_EX_KEY = "forge_fav_exercises_v1";
const CUSTOM_LADDERS_KEY = "forge_custom_ladders_v1";

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function ExerciseLibrary({
  stats,
  equipment,
  activeWorkoutId,
  initialQuery = "",
  initialMode = "library",
  initialMuscle = null,
  trainedIds = [],
}: {
  stats: Record<string, ExerciseStat>;
  equipment: string[];
  activeWorkoutId: string | null;
  initialQuery?: string;
  initialMode?: "library" | "muscles";
  initialMuscle?: string | null;
  trainedIds?: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<"library" | "muscles">(initialMode);
  const [q, setQ] = useState(initialQuery);
  const [bodyPart, setBodyPart] = useState("");
  const [eqFilter, setEqFilter] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [onlyMyGym, setOnlyMyGym] = useState(false);
  const [viewLayout, setViewLayout] = useState<"list" | "grid">("list");
  const [shown, setShown] = useState(40);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [showLaddersModal, setShowLaddersModal] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [selectedEx, setSelectedEx] = useState<CatalogExercise | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [explorerTerms, setExplorerTerms] = useState<string[]>(
    initialMuscle ? [initialMuscle] : [],
  );
  const [explorerOpenGroup, setExplorerOpenGroup] = useState<string | null>(null);
  const [explorerMatch, setExplorerMatch] = useState<"all" | "any">("all");
  const [showSessionBuilder, setShowSessionBuilder] = useState(false);

  const [customExercises, setCustomExercises] = useState<CatalogExercise[]>([]);
  const [favIds, setFavIds] = useState<string[]>([]);
  const [customLadders, setCustomLadders] = useState<SkillLadderDef[]>([]);
  const [exercisePrefs, setExercisePrefs] = useState<Record<string, ExercisePrefs>>({});

  const [cxName, setCxName] = useState("");
  const [cxMuscle, setCxMuscle] = useState("chest");
  const [cxEq, setCxEq] = useState("barbell");
  const [cxInst, setCxInst] = useState("");

  const [creatingLadder, setCreatingLadder] = useState(false);
  const [ldName, setLdName] = useState("");
  const [ldSteps, setLdSteps] = useState<string[]>(["ex-push-up", "ex-dips"]);

  useEffect(() => {
    setCustomExercises(loadJson<CatalogExercise[]>(CUSTOM_EX_KEY, []));
    setFavIds(loadJson<string[]>(FAV_EX_KEY, []));
    setCustomLadders(loadJson<SkillLadderDef[]>(CUSTOM_LADDERS_KEY, []));
    setExercisePrefs(loadAllExercisePrefs());
  }, []);

  const updateExercisePrefs = (exerciseId: string, patch: ExercisePrefs) => {
    setExercisePrefs(saveExercisePrefs(exerciseId, patch));
  };

  const fullCatalog = useMemo(
    () => [...customExercises, ...FULL_EXERCISE_CATALOG],
    [customExercises],
  );

  const catalogById = useMemo(
    () => new Map(fullCatalog.map((e) => [e.id, e])),
    [fullCatalog],
  );

  const toggleFav = (id: string) => {
    setFavIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem(FAV_EX_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const equipmentOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of fullCatalog) {
      counts.set(e.equipment, (counts.get(e.equipment) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  }, [fullCatalog]);

  const categoryOptions = useMemo(() => {
    const set = new Set(fullCatalog.map((e) => e.category));
    return [...set].sort();
  }, [fullCatalog]);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const list = fullCatalog.filter((e) => {
      if (
        onlyMyGym &&
        equipment.length &&
        !equipment.includes(e.equipment) &&
        e.equipment !== "bodyweight"
      ) {
        return false;
      }
      if (bodyPart && e.bodyPart !== bodyPart) return false;
      if (eqFilter && e.equipment !== eqFilter) return false;
      if (catFilter && e.category !== catFilter) return false;
      if (ql) {
        const aliases = exercisePrefs[e.id]?.aliases ?? [];
        const match =
          e.name.toLowerCase().includes(ql) ||
          aliases.some((al) => al.toLowerCase().includes(ql)) ||
          e.primaryMuscle.toLowerCase().includes(ql) ||
          e.equipment.toLowerCase().includes(ql) ||
          e.bodyPart.toLowerCase().includes(ql) ||
          e.secondaryMuscles.some((s) => s.toLowerCase().includes(ql));
        if (!match) return false;
      }
      return true;
    });

    const favSet = new Set(favIds);
    return list.sort((a, b) => {
      const af = favSet.has(a.id) ? 1 : 0;
      const bf = favSet.has(b.id) ? 1 : 0;
      if (af !== bf) return bf - af;
      if (ql) {
        const ae = a.name.toLowerCase().startsWith(ql) ? 1 : 0;
        const be = b.name.toLowerCase().startsWith(ql) ? 1 : 0;
        if (ae !== be) return be - ae;
      }
      return a.name.localeCompare(b.name);
    });
  }, [
    fullCatalog,
    onlyMyGym,
    equipment,
    bodyPart,
    eqFilter,
    catFilter,
    q,
    favIds,
    exercisePrefs,
  ]);

  const explorerLit = useMemo(() => shownMuscles(explorerTerms), [explorerTerms]);

  const explorerCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of OG_MUSCLES) counts[m] = 0;
    for (const e of fullCatalog) {
      if (
        onlyMyGym &&
        equipment.length &&
        !equipment.includes(e.equipment) &&
        e.equipment !== "bodyweight"
      ) {
        continue;
      }
      const hit = ogMusclesOf(e);
      for (const m of Object.keys(hit)) {
        if (hit[m] > 0 && counts[m] !== undefined) counts[m] += 1;
      }
    }
    return counts;
  }, [fullCatalog, onlyMyGym, equipment]);

  const explorerResults = useMemo(() => {
    if (!explorerTerms.length) return [];
    const ql = q.trim().toLowerCase();
    const hits = fullCatalog.filter((e) => {
      if (
        onlyMyGym &&
        equipment.length &&
        !equipment.includes(e.equipment) &&
        e.equipment !== "bodyweight"
      ) {
        return false;
      }
      if (bodyPart && e.bodyPart !== bodyPart) return false;
      if (eqFilter && e.equipment !== eqFilter) return false;
      if (!matchesTerms(ogMusclesOf(e), explorerTerms, explorerMatch)) return false;
      if (ql) {
        const aliases = exercisePrefs[e.id]?.aliases ?? [];
        const match =
          e.name.toLowerCase().includes(ql) ||
          aliases.some((al) => al.toLowerCase().includes(ql)) ||
          e.equipment.toLowerCase().includes(ql) ||
          e.primaryMuscle.toLowerCase().includes(ql);
        if (!match) return false;
      }
      return true;
    });
    const favSet = new Set(favIds);
    return hits.sort((a, b) => {
      const af = favSet.has(a.id) ? 1 : 0;
      const bf = favSet.has(b.id) ? 1 : 0;
      if (af !== bf) return bf - af;
      if (explorerTerms.length === 1 && !groupOfTerm(explorerTerms[0])) {
        return 0;
      }
      return (
        termsWeight(ogMusclesOf(b), explorerTerms) -
        termsWeight(ogMusclesOf(a), explorerTerms)
      );
    });
  }, [
    fullCatalog,
    explorerTerms,
    explorerMatch,
    q,
    bodyPart,
    eqFilter,
    onlyMyGym,
    equipment,
    favIds,
    exercisePrefs,
  ]);

  const activeFilterCount =
    (eqFilter ? 1 : 0) + (catFilter ? 1 : 0) + (onlyMyGym ? 1 : 0);
  const narrowed = !!(q.trim() || bodyPart || activeFilterCount);

  const handleAddToWorkout = (ex: CatalogExercise) => {
    if (activeWorkoutId) {
      startTransition(async () => {
        await addExerciseToWorkout({
          workoutId: activeWorkoutId,
          exerciseId: ex.id,
          customExercise:
            ex.source === "custom"
              ? {
                  name: ex.name,
                  primaryMuscle: ex.primaryMuscle,
                  equipment: ex.equipment,
                  category: ex.category,
                  instructions: ex.instructions,
                }
              : undefined,
        });
        setToastMsg(`Added ${ex.name}`);
      });
      return;
    }
    startTransition(async () => {
      const res = await startRoutineWorkout({
        name: `${ex.name} Session`,
        focus: titleCase(ex.primaryMuscle),
        slots: [
          {
            exerciseId: ex.id,
            sets: 3,
            repsMin: 8,
            repsMax: 12,
            restSec: 90,
            rpeTarget: 8,
            customExercise:
              ex.source === "custom"
                ? {
                    name: ex.name,
                    primaryMuscle: ex.primaryMuscle,
                    equipment: ex.equipment,
                    category: ex.category,
                    instructions: ex.instructions,
                  }
                : undefined,
          },
        ],
      });
      if (res.ok) router.push(`/app/train/${res.workoutId}`);
    });
  };

  const handleStartBuiltSession = (picks: SessionPick[], title: string) => {
    if (!picks.length) return;
    startTransition(async () => {
      const res = await startRoutineWorkout({
        name: title,
        focus: explorerTerms.map(termDisplayName).join(" · "),
        slots: picks.map((p) => ({
          exerciseId: p.id,
          sets: p.sets,
          repsMin: p.reps,
          repsMax: p.reps,
          restSec: p.restSec,
          rpeTarget: 8,
          customExercise:
            p.exercise.source === "custom"
              ? {
                  name: p.exercise.name,
                  primaryMuscle: p.exercise.primaryMuscle,
                  equipment: p.exercise.equipment,
                  category: p.exercise.category,
                  instructions: p.exercise.instructions,
                }
              : undefined,
        })),
      });
      setShowSessionBuilder(false);
      if (res.ok) router.push(`/app/train/${res.workoutId}`);
    });
  };

  const handleSaveBuiltRoutine = (picks: SessionPick[], title: string) => {
    if (!picks.length) return;
    startTransition(async () => {
      const res = await saveBuiltRoutine({
        name: title,
        focus: explorerTerms.map(termDisplayName).join(" · "),
        slots: picks.map((p) => ({
          exerciseId: p.id,
          sets: p.sets,
          repsMin: p.reps,
          repsMax: p.reps,
          restSec: p.restSec,
          rpeTarget: 8,
          customExercise:
            p.exercise.source === "custom"
              ? {
                  name: p.exercise.name,
                  primaryMuscle: p.exercise.primaryMuscle,
                  equipment: p.exercise.equipment,
                  category: p.exercise.category,
                  instructions: p.exercise.instructions,
                }
              : undefined,
        })),
      });
      setShowSessionBuilder(false);
      if (res.ok) setToastMsg(`Saved "${title}"`);
    });
  };

  const handleSaveCustomExercise = () => {
    const clean = cxName.trim();
    if (!clean) return;
    const newEx: CatalogExercise = {
      id: `custom-${Date.now().toString(36)}`,
      slug: `custom-${clean.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      name: clean,
      primaryMuscle: cxMuscle,
      secondaryMuscles: [],
      bodyPart:
        cxMuscle === "chest"
          ? "chest"
          : cxMuscle === "back" || cxMuscle === "lats"
            ? "back"
            : "waist",
      equipment: cxEq,
      category: "strength",
      pattern:
        cxMuscle === "chest"
          ? "horizontal_push"
          : cxMuscle === "lats"
            ? "vertical_pull"
            : cxMuscle === "quads"
              ? "squat"
              : "hinge",
      unilateral: false,
      difficulty: "intermediate",
      instructions: cxInst.trim()
        ? cxInst.split("\n").filter(Boolean)
        : [`Perform ${clean} with steady tempo and full control.`],
      cues: [`Keep tension on ${MUSCLE_METADATA[cxMuscle]?.name ?? cxMuscle}.`],
      tempo: "2-0-1",
      popularity: 80,
      muscleWeights: { [cxMuscle]: 1 },
      source: "custom",
    };
    const next = [newEx, ...customExercises];
    setCustomExercises(next);
    try {
      localStorage.setItem(CUSTOM_EX_KEY, JSON.stringify(next));
    } catch {}
    setCxName("");
    setCxInst("");
    setShowCustomModal(false);
    setSelectedEx(newEx);
    setToastMsg(`Created "${clean}"`);
  };

  const handleSaveCustomLadder = () => {
    const clean = ldName.trim() || "Custom Ladder";
    if (ldSteps.length < 2) return;
    const nextLadder: SkillLadderDef = {
      id: `own-${Date.now().toString(36)}`,
      name: clean,
      description: "Custom bodyweight progression chain.",
      steps: ldSteps,
    };
    const next = [nextLadder, ...customLadders];
    setCustomLadders(next);
    try {
      localStorage.setItem(CUSTOM_LADDERS_KEY, JSON.stringify(next));
    } catch {}
    setCreatingLadder(false);
    setLdName("");
    setToastMsg(`Saved "${clean}"`);
  };

  const displayedList = mode === "muscles" ? explorerResults : filtered;
  const trainedSet = new Set(trainedIds);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          {mode === "muscles" && (
            <IconButton
              type="button"
              variant="surface"
              aria-label="Back to exercises"
              onClick={() => setMode("library")}
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </IconButton>
          )}
          <div>
            <h1 className="text-[var(--font-large-title-size)] font-bold leading-[var(--font-large-title-leading)] tracking-[var(--font-large-title-tracking)] text-[var(--token-text)]">
              {mode === "muscles" ? "Muscles" : "Exercises"}
            </h1>
            <p className="mt-1 text-[15px] text-[var(--token-text-secondary)] tabular-nums">
              {mode === "muscles"
                ? "Pick a muscle to filter or build a session"
                : `${FULL_EXERCISE_CATALOG.length.toLocaleString()} exercises${customExercises.length ? ` + ${customExercises.length} custom` : ""}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={mode === "muscles" ? "primary" : "secondary"}
            size="md"
            onClick={() => setMode(mode === "muscles" ? "library" : "muscles")}
          >
            <User className="size-4" aria-hidden="true" />
            {mode === "muscles" ? "Library" : "Muscles"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => setShowLaddersModal(true)}
          >
            <Layers className="size-4" aria-hidden="true" />
            Ladders
          </Button>
          <ButtonLink href="/app/form-check" variant="secondary" size="md">
            <Camera className="size-4" aria-hidden="true" />
            Form Check
          </ButtonLink>
        </div>
      </header>

      {/* Muscle Explorer */}
      {mode === "muscles" && (
        <section className="rounded-[var(--radius-card)] bg-[var(--token-surface)] p-5 shadow-[var(--shadow-card)] space-y-4">
          <BodyMap
            interactive
            openGymSlugs
            view="both"
            selectedMuscles={explorerLit}
            onSelectMuscle={(slug) => {
              setExplorerTerms((cur) => toggleTerm(cur, slug));
              setEqFilter("");
              setShown(40);
            }}
            showDetailsCard={false}
            svgHeightClass="max-h-[260px]"
          />

          <div className="flex flex-wrap gap-2" role="group" aria-label="Muscle groups">
            {OG_MUSCLE_GROUPS.map((g) => {
              const single = g.muscles.length === 1;
              const term = groupTerm(g.id);
              const on = single
                ? explorerTerms.includes(g.muscles[0])
                : explorerTerms.includes(term);
              const expanded = explorerOpenGroup === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={on}
                  aria-expanded={single ? undefined : expanded}
                  onClick={() => {
                    if (single) {
                      setExplorerTerms((cur) => toggleTerm(cur, g.muscles[0]));
                    } else {
                      setExplorerTerms((cur) => toggleTerm(cur, term));
                      setExplorerOpenGroup(on && expanded ? null : g.id);
                    }
                    setEqFilter("");
                    setShown(40);
                  }}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-colors",
                    on
                      ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                      : "bg-[var(--token-surface-raised)] text-[var(--token-text)]",
                  )}
                >
                  <span>{g.name}</span>
                  {!single &&
                    (expanded ? (
                      <ChevronUp className="size-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="size-3.5" aria-hidden="true" />
                    ))}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              OG_MUSCLE_GROUPS.find((g) => g.id === explorerOpenGroup)?.muscles ??
              OG_MUSCLES
            ).map((m) => {
              const on = explorerTerms.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setExplorerTerms((cur) => toggleTerm(cur, m));
                    setEqFilter("");
                    setShown(40);
                  }}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors",
                    on
                      ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                      : "bg-[var(--token-surface-raised)] text-[var(--token-text-secondary)]",
                  )}
                >
                  <span>{OG_MUSCLE_NAME[m] ?? m}</span>
                  <span className="tabular-nums opacity-75">
                    {explorerCounts[m] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {explorerTerms.length > 1 && (
            <SegmentedControl
              label="Match mode"
              value={explorerMatch}
              onChange={(val) => {
                setExplorerMatch(val as "all" | "any");
                setShown(40);
              }}
              options={[
                { value: "all", label: "All selected" },
                { value: "any", label: "Any selected" },
              ]}
            />
          )}

          {explorerTerms.length > 0 && (
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => setShowSessionBuilder(true)}
            >
              <Sparkles className="size-4" aria-hidden="true" />
              Build Session
            </Button>
          )}
        </section>
      )}

      {mode === "muscles" && explorerTerms.length > 0 && (
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[17px] font-semibold text-[var(--token-text)]">
            {explorerTerms
              .map(termDisplayName)
              .join(explorerMatch === "all" ? " + " : " / ")}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={() => {
              setExplorerTerms([]);
              setExplorerOpenGroup(null);
              setEqFilter("");
              setShown(40);
            }}
          >
            Clear
          </Button>
        </div>
      )}

      {/* Search + Layout toggle */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--token-text-tertiary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setShown(40);
            }}
            placeholder="Search exercises"
            aria-label="Search exercises"
            className="h-12 w-full rounded-[var(--radius-md)] bg-[var(--token-surface)] pl-10 pr-20 text-[15px] text-[var(--token-text)] placeholder:text-[var(--token-text-tertiary)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
          />
          {narrowed && (
            <span className="absolute right-12 top-1/2 -translate-y-1/2 rounded-full bg-[var(--token-surface-raised)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--token-text-secondary)] tabular-nums">
              {displayedList.length}
            </span>
          )}
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setShown(40);
              }}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center text-[var(--token-text-secondary)] hover:text-[var(--token-text)]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <IconButton
          type="button"
          variant="surface"
          aria-label={viewLayout === "list" ? "Switch to grid" : "Switch to list"}
          onClick={() => setViewLayout((v) => (v === "list" ? "grid" : "list"))}
        >
          {viewLayout === "list" ? (
            <LayoutGrid className="size-5" aria-hidden="true" />
          ) : (
            <List className="size-5" aria-hidden="true" />
          )}
        </IconButton>
      </div>

      {/* Filter Pills */}
      {mode === "library" && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setShowFiltersModal(true)}
            className={cn(
              "inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-colors",
              activeFilterCount
                ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                : "bg-[var(--token-surface)] text-[var(--token-text)]",
            )}
          >
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>

          {eqFilter && (
            <button
              type="button"
              onClick={() => setEqFilter("")}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--token-surface-raised)] px-3.5 text-[13px] font-medium text-[var(--token-text)]"
            >
              {titleCase(eqFilter)}
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
          {catFilter && (
            <button
              type="button"
              onClick={() => setCatFilter("")}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--token-surface-raised)] px-3.5 text-[13px] font-medium text-[var(--token-text)]"
            >
              {titleCase(catFilter)}
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}

          {BODYPART_CHIPS.map((bp) => {
            const on = bodyPart === bp.key;
            return (
              <button
                key={bp.key}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setBodyPart(on ? "" : bp.key);
                  setShown(40);
                }}
                className={cn(
                  "inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-colors",
                  on
                    ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                    : "bg-[var(--token-surface)] text-[var(--token-text-secondary)] hover:text-[var(--token-text)]",
                )}
              >
                {bp.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Results */}
      {mode === "muscles" && !explorerTerms.length ? (
        <EmptyState
          icon={<Dumbbell className="size-7" aria-hidden="true" />}
          title="Pick a muscle"
          line="Select any muscle above to see matching exercises."
        />
      ) : displayedList.length === 0 ? (
        <EmptyState
          icon={<Search className="size-7" aria-hidden="true" />}
          title="No matches"
          line="Try another search or reset your active filters."
          actionLabel="Reset Filters"
          onAction={() => {
            setQ("");
            setBodyPart("");
            setEqFilter("");
            setCatFilter("");
            setOnlyMyGym(false);
          }}
        />
      ) : (
        <div
          className={cn(
            viewLayout === "grid"
              ? "grid grid-cols-1 gap-3 md:grid-cols-2"
              : "",
          )}
        >
          {viewLayout === "list" ? (
            <ListGroup>
              {mode === "library" && (
                <ListRow
                  leading={<Plus className="size-5 text-[var(--token-accent)]" aria-hidden="true" />}
                  title="New Exercise"
                  subtitle="Create your own movement"
                  onClick={() => setShowCustomModal(true)}
                  chevron
                />
              )}
              {displayedList.slice(0, shown).map((ex) => {
                const st = stats[ex.id];
                const isFav = favIds.includes(ex.id);
                return (
                  <div key={ex.id} className="flex items-center gap-2 pr-3">
                    <div className="min-w-0 flex-1">
                      <ListRow
                        leading={
                          <ExerciseMotionDemo
                            openGymId={ex.openGymId}
                            pattern={ex.pattern}
                            equipment={ex.equipment}
                            primaryMuscle={ex.primaryMuscle}
                            secondaryMuscles={ex.secondaryMuscles}
                            muscleWeights={ex.muscleWeights}
                            name={ex.name}
                            size="sm"
                          />
                        }
                        title={ex.name}
                        subtitle={`${isFav ? "★ · " : ""}${ex.targetName ?? MUSCLE_METADATA[ex.primaryMuscle]?.name ?? titleCase(ex.primaryMuscle)} · ${titleCase(ex.equipment)}`}
                        trailing={
                          st?.pr != null && st.pr > 0 ? (
                            <span className="text-[13px] font-semibold text-[var(--token-success)] tabular-nums">
                              {st.pr} kg
                            </span>
                          ) : undefined
                        }
                        onClick={() => setSelectedEx(ex)}
                      />
                    </div>
                    <IconButton
                      type="button"
                      variant="surface"
                      aria-label={`Add ${ex.name}`}
                      disabled={pending}
                      onClick={() => handleAddToWorkout(ex)}
                    >
                      <Plus className="size-4" aria-hidden="true" />
                    </IconButton>
                  </div>
                );
              })}
            </ListGroup>
          ) : (
            <>
              {mode === "library" && (
                <button
                  type="button"
                  onClick={() => setShowCustomModal(true)}
                  className="flex min-h-[76px] items-center gap-3 rounded-[var(--radius-card)] bg-[var(--token-surface)] p-4 text-left shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--token-surface-raised)]"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--token-surface-raised)] text-[var(--token-accent)]">
                    <Plus className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] font-medium text-[var(--token-text)]">
                      New Exercise
                    </p>
                    <p className="text-[13px] text-[var(--token-text-secondary)]">
                      Create your own movement
                    </p>
                  </div>
                </button>
              )}
              {displayedList.slice(0, shown).map((ex) => {
                const st = stats[ex.id];
                const isFav = favIds.includes(ex.id);
                return (
                  <div
                    key={ex.id}
                    className="flex items-center gap-3 rounded-[var(--radius-card)] bg-[var(--token-surface)] p-3.5 shadow-[var(--shadow-card)]"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedEx(ex)}
                      className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <ExerciseMotionDemo
                        openGymId={ex.openGymId}
                        pattern={ex.pattern}
                        equipment={ex.equipment}
                        primaryMuscle={ex.primaryMuscle}
                        secondaryMuscles={ex.secondaryMuscles}
                        muscleWeights={ex.muscleWeights}
                        name={ex.name}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 truncate text-[15px] font-medium text-[var(--token-text)]">
                          {isFav && (
                            <Star
                              className="size-3.5 shrink-0 fill-[var(--token-warning)] text-[var(--token-warning)]"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">{ex.name}</span>
                        </p>
                        <p className="truncate text-[13px] text-[var(--token-text-secondary)]">
                          {ex.targetName ??
                            MUSCLE_METADATA[ex.primaryMuscle]?.name ??
                            titleCase(ex.primaryMuscle)}{" "}
                          · {titleCase(ex.equipment)}
                          {st?.pr ? ` · ${st.pr} kg` : ""}
                        </p>
                      </div>
                    </button>
                    <IconButton
                      type="button"
                      variant="surface"
                      aria-label={`Add ${ex.name}`}
                      disabled={pending}
                      onClick={() => handleAddToWorkout(ex)}
                    >
                      <Plus className="size-4" aria-hidden="true" />
                    </IconButton>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {displayedList.length > shown && (
        <Button
          type="button"
          variant="secondary"
          size="lg"
          fullWidth
          onClick={() => setShown((s) => s + 40)}
        >
          Show More ({displayedList.length - shown})
        </Button>
      )}

      {/* Filters Sheet */}
      <Sheet
        open={showFiltersModal}
        onClose={() => setShowFiltersModal(false)}
        title="Filters"
      >
        <div className="space-y-5">
          <div className="rounded-[var(--radius-card)] bg-[var(--token-surface-raised)] p-4">
            <Toggle
              checked={onlyMyGym}
              onChange={setOnlyMyGym}
              label="Only my equipment"
              description={`${equipment.length} saved in You`}
            />
          </div>

          <div>
            <p className="mb-2 text-[13px] font-medium text-[var(--token-text-secondary)]">
              Type
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCatFilter("")}
                className={cn(
                  "min-h-[44px] rounded-full px-4 text-[13px] font-medium",
                  !catFilter
                    ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                    : "bg-[var(--token-surface-raised)] text-[var(--token-text-secondary)]",
                )}
              >
                All
              </button>
              {categoryOptions.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(catFilter === cat ? "" : cat)}
                  className={cn(
                    "min-h-[44px] rounded-full px-4 text-[13px] font-medium",
                    catFilter === cat
                      ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                      : "bg-[var(--token-surface-raised)] text-[var(--token-text-secondary)]",
                  )}
                >
                  {titleCase(cat)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[13px] font-medium text-[var(--token-text-secondary)]">
              Equipment
            </p>
            <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
              <button
                type="button"
                onClick={() => setEqFilter("")}
                className={cn(
                  "min-h-[44px] rounded-full px-4 text-[13px] font-medium",
                  !eqFilter
                    ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                    : "bg-[var(--token-surface-raised)] text-[var(--token-text-secondary)]",
                )}
              >
                All
              </button>
              {equipmentOptions.map((eq) => (
                <button
                  key={eq}
                  type="button"
                  onClick={() => setEqFilter(eqFilter === eq ? "" : eq)}
                  className={cn(
                    "min-h-[44px] rounded-full px-4 text-[13px] font-medium",
                    eqFilter === eq
                      ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                      : "bg-[var(--token-surface-raised)] text-[var(--token-text-secondary)]",
                  )}
                >
                  {titleCase(eq)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="flex-1"
              onClick={() => {
                setEqFilter("");
                setCatFilter("");
                setOnlyMyGym(false);
              }}
            >
              Reset
            </Button>
            <Button
              type="button"
              variant="primary"
              size="lg"
              className="flex-1"
              onClick={() => setShowFiltersModal(false)}
            >
              Show ({filtered.length})
            </Button>
          </div>
        </div>
      </Sheet>

      {/* Skill Ladders Sheet */}
      <Sheet
        open={showLaddersModal}
        onClose={() => setShowLaddersModal(false)}
        title="Skill Ladders"
      >
        <div className="space-y-4">
          {[...customLadders, ...SKILL_LADDERS].map((ladder) => {
            let reached = -1;
            ladder.steps.forEach((sid, i) => {
              if (trainedSet.has(sid)) reached = i;
            });
            const nextIdx = Math.min(ladder.steps.length - 1, reached + 1);
            const nextEx = catalogById.get(ladder.steps[nextIdx]);

            return (
              <div
                key={ladder.id}
                className="rounded-[var(--radius-card)] bg-[var(--token-surface-raised)] p-4 space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[17px] font-semibold text-[var(--token-text)]">
                    {ladder.name}
                  </p>
                  <span className="text-[13px] text-[var(--token-text-secondary)] tabular-nums">
                    {reached < 0
                      ? "0"
                      : reached + 1}
                    /{ladder.steps.length}
                  </span>
                </div>
                <p className="text-[13px] text-[var(--token-text-secondary)]">
                  {ladder.description}
                </p>

                <ListGroup>
                  {ladder.steps.map((stepId, idx) => {
                    const ex = catalogById.get(stepId);
                    if (!ex) return null;
                    const state =
                      idx <= reached ? "done" : idx === nextIdx ? "next" : "todo";
                    return (
                      <ListRow
                        key={stepId}
                        leading={
                          <span
                            className={cn(
                              "grid size-6 place-items-center rounded-full text-[12px] font-semibold",
                              state === "done"
                                ? "bg-[var(--token-success)] text-[var(--token-accent-on-fill)]"
                                : state === "next"
                                  ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                                  : "bg-[var(--token-surface-raised)] text-[var(--token-text-secondary)]",
                            )}
                          >
                            {state === "done" ? (
                              <Check className="size-3.5" aria-hidden="true" />
                            ) : (
                              idx + 1
                            )}
                          </span>
                        }
                        title={ex.name}
                        subtitle={state === "done" ? "Completed" : undefined}
                        trailing={
                          state === "next" ? (
                            <span className="text-[13px] font-medium text-[var(--token-accent-text)]">
                              Next
                            </span>
                          ) : undefined
                        }
                        onClick={() => {
                          setShowLaddersModal(false);
                          setSelectedEx(ex);
                        }}
                      />
                    );
                  })}
                </ListGroup>

                {nextEx && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    fullWidth
                    onClick={() => {
                      setShowLaddersModal(false);
                      handleAddToWorkout(nextEx);
                    }}
                  >
                    <Play className="size-4 fill-current" aria-hidden="true" />
                    Train {nextEx.name}
                  </Button>
                )}
              </div>
            );
          })}

          {creatingLadder ? (
            <div className="rounded-[var(--radius-card)] bg-[var(--token-surface-raised)] p-4 space-y-3">
              <Input
                label="Ladder name"
                value={ldName}
                onChange={(e) => setLdName(e.target.value)}
                placeholder="e.g. Ring Muscle-Up"
              />
              <p className="text-[13px] text-[var(--token-text-secondary)]">
                Steps: {ldSteps.map((s) => catalogById.get(s)?.name ?? s).join(" -> ")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "ex-push-up",
                  "ex-dips",
                  "ex-pull-up",
                  "ex-plank",
                  "ex-goblet-squat",
                  "ex-overhead-press",
                ].map((id) => {
                  const ex = catalogById.get(id);
                  if (!ex) return null;
                  const active = ldSteps.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        setLdSteps((cur) =>
                          active ? cur.filter((x) => x !== id) : [...cur, id],
                        )
                      }
                      className={cn(
                        "min-h-[44px] rounded-full px-3.5 text-[13px] font-medium",
                        active
                          ? "bg-[var(--token-accent-fill)] text-[var(--token-accent-on-fill)]"
                          : "bg-[var(--token-surface)] text-[var(--token-text-secondary)]",
                      )}
                    >
                      {ex.name}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  className="flex-1"
                  onClick={() => setCreatingLadder(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="flex-1"
                  onClick={handleSaveCustomLadder}
                >
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              fullWidth
              onClick={() => setCreatingLadder(true)}
            >
              <Plus className="size-4" aria-hidden="true" />
              New Ladder
            </Button>
          )}
        </div>
      </Sheet>

      {/* Custom Exercise Sheet */}
      <Sheet
        open={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        title="New Exercise"
      >
        <div className="space-y-4">
          <Input
            label="Name"
            value={cxName}
            onChange={(e) => setCxName(e.target.value)}
            placeholder="e.g. Belt Squat"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--token-text-secondary)]">
                Muscle
              </label>
              <select
                value={cxMuscle}
                onChange={(e) => setCxMuscle(e.target.value)}
                className="h-12 w-full rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] px-3 text-[15px] text-[var(--token-text)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
              >
                {EXPLORER_MUSCLES.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--token-text-secondary)]">
                Equipment
              </label>
              <select
                value={cxEq}
                onChange={(e) => setCxEq(e.target.value)}
                className="h-12 w-full rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] px-3 text-[15px] text-[var(--token-text)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
              >
                {[
                  "barbell",
                  "dumbbell",
                  "machine",
                  "cable",
                  "bodyweight",
                  "kettlebell",
                  "bands",
                ].map((eq) => (
                  <option key={eq} value={eq}>
                    {titleCase(eq)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[var(--token-text-secondary)]">
              Instructions
            </label>
            <textarea
              rows={3}
              value={cxInst}
              onChange={(e) => setCxInst(e.target.value)}
              placeholder="Optional cues (one per line)"
              className="w-full rounded-[var(--radius-md)] bg-[var(--token-surface-raised)] p-3 text-[15px] text-[var(--token-text)] placeholder:text-[var(--token-text-tertiary)] focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
            />
          </div>
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            disabled={!cxName.trim()}
            onClick={handleSaveCustomExercise}
          >
            Save
          </Button>
        </div>
      </Sheet>

      {showSessionBuilder && explorerTerms.length > 0 && (
        <SessionBuilderModal
          terms={explorerTerms}
          catalog={fullCatalog}
          stats={stats}
          favIds={favIds}
          equipment={equipment}
          onlyMyGym={onlyMyGym}
          pending={pending}
          onInspectExercise={(ex) => setSelectedEx(ex)}
          onStartWorkout={handleStartBuiltSession}
          onSaveAsRoutine={handleSaveBuiltRoutine}
          onClose={() => setShowSessionBuilder(false)}
        />
      )}

      {selectedEx && (
        <ExerciseDetailSheet
          exercise={selectedEx}
          stat={stats[selectedEx.id]}
          isFav={favIds.includes(selectedEx.id)}
          prefs={exercisePrefs[selectedEx.id] ?? {}}
          activeWorkoutId={activeWorkoutId}
          pending={pending}
          onToggleFav={toggleFav}
          onUpdatePrefs={updateExercisePrefs}
          onClose={() => setSelectedEx(null)}
          onTrainNow={(target) => {
            setSelectedEx(null);
            handleAddToWorkout(target);
          }}
        />
      )}

      <Toast message={toastMsg} tone="success" onDismiss={() => setToastMsg(null)} />
    </div>
  );
}
