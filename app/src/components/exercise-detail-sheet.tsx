"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Check, ExternalLink, Play, Star, Trash2 } from "lucide-react";
import { cn, titleCase } from "@/lib/utils";
import {
  computeEpley1RM,
  computeMusclePercentages,
  type CatalogExercise,
} from "@/lib/opengym-catalog";
import { BodyMap, MUSCLE_METADATA } from "@/components/body-map";
import { ExerciseMotionDemo } from "@/components/exercise-motion";
import {
  deleteOwnExerciseMedia,
  fileToDataUrl,
  getOwnExerciseMedia,
  putOwnExerciseMedia,
  type ExercisePrefs,
  type ExerciseWeightUnit,
  type StoredOwnMedia,
} from "@/lib/own-media-db";
import type { ExerciseStat } from "./exercise-library";
import {
  Button,
  IconButton,
  Input,
  ListGroup,
  ListRow,
  SegmentedControl,
  Sheet,
  Toggle,
} from "@/components/ui";

export function ExerciseDetailSheet({
  exercise,
  stat,
  isFav,
  prefs,
  activeWorkoutId,
  pending,
  onToggleFav,
  onUpdatePrefs,
  onClose,
  onTrainNow,
}: {
  exercise: CatalogExercise;
  stat?: ExerciseStat;
  isFav: boolean;
  prefs: ExercisePrefs;
  activeWorkoutId: string | null;
  pending: boolean;
  onToggleFav: (id: string) => void;
  onUpdatePrefs: (exerciseId: string, patch: ExercisePrefs) => void;
  onClose: () => void;
  onTrainNow: (ex: CatalogExercise) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [viewMode, setViewMode] = useState<"motion" | "anatomy">("motion");
  const [editingAliases, setEditingAliases] = useState(false);
  const [aliasDraft, setAliasDraft] = useState("");
  const [ownMedia, setOwnMedia] = useState<StoredOwnMedia | null>(null);
  const [showingOwn, setShowingOwn] = useState(Boolean(prefs.showOwnFirst));
  const [mediaBusy, setMediaBusy] = useState(false);

  const [calcWeight, setCalcWeight] = useState<string>(
    stat?.lastWeight != null && stat.lastWeight > 0 ? String(stat.lastWeight) : "20",
  );
  const [calcReps, setCalcReps] = useState<string>(
    stat?.lastReps != null && stat.lastReps > 0 ? String(stat.lastReps) : "5",
  );

  useEffect(() => {
    setAliasDraft((prefs.aliases ?? []).join(", "));
  }, [exercise.id, prefs.aliases]);

  useEffect(() => {
    let alive = true;
    getOwnExerciseMedia(exercise.id).then((rec) => {
      if (!alive) return;
      setOwnMedia(rec);
      if (rec) setShowingOwn(prefs.showOwnFirst !== false);
    });
    return () => {
      alive = false;
    };
  }, [exercise.id, prefs.showOwnFirst]);

  const muscleShares = useMemo(() => computeMusclePercentages(exercise), [exercise]);
  const weightUnit: ExerciseWeightUnit = prefs.weightUnit ?? "default";
  const plateLoading = Boolean(prefs.plateLoading);
  const baseWeightKg = prefs.baseWeightKg ?? 0;

  const estimated1RM = useMemo(
    () => computeEpley1RM(Number(calcWeight) || 0, Number(calcReps) || 0),
    [calcWeight, calcReps],
  );

  const unitLabel = weightUnit === "lb" ? "lb" : "kg";
  const issueHref = `https://github.com/DuarteSantos8/openGym/issues/new?template=exercise.yml&exercise=${encodeURIComponent(
    `${exercise.openGymId ?? exercise.id}, ${exercise.name}`,
  )}`;

  async function handleFilePicked(file: File | null) {
    if (!file) return;
    setMediaBusy(true);
    try {
      const kind: "image" | "video" = file.type.startsWith("video/") ? "video" : "image";
      const dataUrl = await fileToDataUrl(file);
      const record: StoredOwnMedia = {
        exerciseId: exercise.id,
        kind,
        mimeType: file.type || (kind === "video" ? "video/mp4" : "image/jpeg"),
        dataUrl,
        updatedAt: Date.now(),
      };
      await putOwnExerciseMedia(record);
      setOwnMedia(record);
      setShowingOwn(true);
      onUpdatePrefs(exercise.id, { showOwnFirst: true });
    } finally {
      setMediaBusy(false);
    }
  }

  async function handleRemoveMedia() {
    setMediaBusy(true);
    try {
      await deleteOwnExerciseMedia(exercise.id);
      setOwnMedia(null);
      setShowingOwn(false);
    } finally {
      setMediaBusy(false);
    }
  }

  function saveAliases() {
    const clean = aliasDraft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdatePrefs(exercise.id, { aliases: clean });
    setEditingAliases(false);
  }

  return (
    <Sheet open onClose={onClose} title={exercise.name}>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <SegmentedControl
            label="Exercise view"
            value={viewMode}
            onChange={(val) => setViewMode(val as "motion" | "anatomy")}
            options={[
              { value: "motion", label: "Demo" },
              { value: "anatomy", label: "Muscles" },
            ]}
            className="flex-1"
          />
          <IconButton
            type="button"
            variant="surface"
            aria-label={isFav ? "Remove favourite" : "Favourite exercise"}
            onClick={() => onToggleFav(exercise.id)}
          >
            <Star
              className={cn(
                "size-4",
                isFav
                  ? "fill-[var(--token-warning)] text-[var(--token-warning)]"
                  : "text-[var(--token-text-secondary)]",
              )}
              aria-hidden="true"
            />
          </IconButton>
        </div>

        {viewMode === "motion" ? (
          <ExerciseMotionDemo
            openGymId={exercise.openGymId}
            pattern={exercise.pattern}
            equipment={exercise.equipment}
            primaryMuscle={exercise.primaryMuscle}
            secondaryMuscles={exercise.secondaryMuscles}
            muscleWeights={exercise.muscleWeights}
            name={exercise.name}
            customMedia={ownMedia ? { kind: ownMedia.kind, dataUrl: ownMedia.dataUrl } : null}
            showingOwn={showingOwn}
            onToggleOwn={() => setShowingOwn((s) => !s)}
            size="lg"
            interactive
          />
        ) : (
          <div className="flex items-center justify-center rounded-[var(--radius-card)] bg-[var(--token-surface-raised)] p-4">
            <BodyMap
              selectedMuscle={exercise.primaryMuscle}
              secondaryMuscles={exercise.secondaryMuscles}
              highlightWeights={exercise.muscleWeights}
              interactive={false}
              showDetailsCard={false}
              svgHeightClass="max-h-[225px]"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-[var(--token-surface-raised)] px-3 py-1 text-[13px] font-medium text-[var(--token-text)]">
            {titleCase(exercise.equipment)}
          </span>
          <span className="rounded-full bg-[var(--token-surface-raised)] px-3 py-1 text-[13px] font-medium text-[var(--token-text-secondary)]">
            {titleCase(exercise.bodyPart)}
          </span>
          {muscleShares.map((m) => (
            <span
              key={m.label}
              className={cn(
                "rounded-full bg-[var(--token-surface-raised)] px-3 py-1 text-[13px] font-medium tabular-nums",
                m.isPrimary ? "text-[var(--token-accent-text)]" : "text-[var(--token-text-secondary)]",
              )}
            >
              {m.label} {m.pct}%
            </span>
          ))}
        </div>

        {/* Aliases */}
        <div>
          {!editingAliases ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={() => setEditingAliases(true)}
              >
                + {prefs.aliases?.length ? "Edit aliases" : "Add alias"}
              </Button>
              {prefs.aliases?.map((al) => (
                <span
                  key={al}
                  className="rounded-full bg-[var(--token-surface-raised)] px-2.5 py-1 text-[13px] text-[var(--token-text)]"
                >
                  {al}
                </span>
              ))}
            </div>
          ) : (
            <div className="space-y-2 rounded-[var(--radius-card)] bg-[var(--token-surface-raised)] p-3.5">
              <Input
                label="Aliases"
                value={aliasDraft}
                onChange={(e) => setAliasDraft(e.target.value)}
                placeholder="Comma separated"
              />
              <div className="flex gap-2">
                <Button type="button" variant="primary" size="md" onClick={saveAliases}>
                  <Check className="size-4" aria-hidden="true" />
                  Save
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setEditingAliases(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Own device-only media */}
        <ListGroup>
          <ListRow
            leading={<Camera className="size-4" aria-hidden="true" />}
            title="Your video or photo"
            subtitle={ownMedia ? "Saved on device" : "Only you see it"}
            trailing={
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={mediaBusy}
                  onClick={() => fileRef.current?.click()}
                >
                  {mediaBusy ? "Saving..." : ownMedia ? "Change" : "Add"}
                </Button>
                {ownMedia && (
                  <IconButton
                    type="button"
                    variant="ghost"
                    aria-label="Remove media"
                    onClick={handleRemoveMedia}
                  >
                    <Trash2 className="size-4 text-[var(--token-danger)]" aria-hidden="true" />
                  </IconButton>
                )}
              </div>
            }
          />
          {ownMedia && (
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-[15px] text-[var(--token-text)]">Show first</span>
              <SegmentedControl
                label="Default player view"
                value={showingOwn ? "own" : "anim"}
                onChange={(v) => {
                  const next = v === "own";
                  setShowingOwn(next);
                  onUpdatePrefs(exercise.id, { showOwnFirst: next });
                }}
                options={[
                  { value: "own", label: "Yours" },
                  { value: "anim", label: "Demo" },
                ]}
              />
            </div>
          )}
        </ListGroup>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            e.target.value = "";
            void handleFilePicked(f);
          }}
        />

        {exercise.description && (
          <p className="text-[15px] leading-relaxed text-[var(--token-text-secondary)]">
            {exercise.description}
          </p>
        )}

        {/* Settings: Unit & Plate loading */}
        <ListGroup>
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <span className="text-[15px] font-medium text-[var(--token-text)]">Unit</span>
            <SegmentedControl
              label="Exercise unit"
              value={weightUnit}
              onChange={(u) =>
                onUpdatePrefs(exercise.id, { weightUnit: u as ExerciseWeightUnit })
              }
              options={[
                { value: "default", label: "Default" },
                { value: "kg", label: "kg" },
                { value: "lb", label: "lb" },
              ]}
            />
          </div>
          <div className="px-4 py-3.5">
            <Toggle
              checked={plateLoading}
              onChange={(v) => onUpdatePrefs(exercise.id, { plateLoading: v })}
              label="Plate loaded"
              description="Calculates plates from bar or sled weight"
            />
          </div>
          {plateLoading && (
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <span className="text-[15px] text-[var(--token-text)]">
                Base weight ({unitLabel})
              </span>
              <input
                type="number"
                min="0"
                step="2.5"
                value={baseWeightKg}
                aria-label={`Base weight (${unitLabel})`}
                onChange={(e) =>
                  onUpdatePrefs(exercise.id, {
                    baseWeightKg: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-11 w-24 rounded-[var(--radius-sm)] bg-[var(--token-surface-raised)] px-3 text-right text-[15px] font-medium text-[var(--token-text)] tabular-nums focus-visible:outline-2 focus-visible:outline-[var(--token-accent)]"
              />
            </div>
          )}
        </ListGroup>

        {/* Estimated 1RM */}
        <div className="rounded-[var(--radius-card)] bg-[var(--token-surface-raised)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-semibold text-[var(--token-text)]">Estimated 1RM</p>
            {stat?.pr ? (
              <span className="text-[13px] font-medium text-[var(--token-success)] tabular-nums">
                PR {stat.pr} kg
              </span>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-2.5 items-end">
            <Input
              label={`Weight (${unitLabel})`}
              type="number"
              min="0"
              step="0.5"
              value={calcWeight}
              onChange={(e) => setCalcWeight(e.target.value)}
            />
            <Input
              label="Reps"
              type="number"
              min="1"
              max="30"
              value={calcReps}
              onChange={(e) => setCalcReps(e.target.value)}
            />
            <div className="rounded-[var(--radius-md)] bg-[var(--token-surface)] px-3 py-2 text-right">
              <p className="text-[12px] text-[var(--token-text-secondary)]">Est.</p>
              <p className="text-[17px] font-semibold text-[var(--token-accent-text)] tabular-nums">
                {estimated1RM} {unitLabel}
              </p>
            </div>
          </div>
        </div>

        {/* How to */}
        {exercise.instructions.length > 0 && (
          <div className="rounded-[var(--radius-card)] bg-[var(--token-surface-raised)] p-4">
            <p className="text-[15px] font-semibold text-[var(--token-text)]">How to</p>
            <ol className="mt-2.5 space-y-2 text-[15px] leading-relaxed text-[var(--token-text-secondary)]">
              {exercise.instructions.map((step, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="font-semibold text-[var(--token-accent-text)] tabular-nums">
                    {idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="flex items-center justify-between text-[13px] text-[var(--token-text-secondary)]">
          <a
            href={issueHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 hover:text-[var(--token-text)]"
          >
            Report issue
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <span>{MUSCLE_METADATA[exercise.primaryMuscle]?.scientific ?? ""}</span>
        </div>

        <div className="flex gap-2.5">
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="flex-1"
            disabled={pending}
            loading={pending}
            onClick={() => onTrainNow(exercise)}
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            {activeWorkoutId ? "Add to Session" : "Train"}
          </Button>
          <Button type="button" variant="secondary" size="lg" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
