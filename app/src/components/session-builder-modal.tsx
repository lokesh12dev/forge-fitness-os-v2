"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Bookmark, Dumbbell, Play, Shuffle } from "lucide-react";
import type { CatalogExercise } from "@/lib/opengym-catalog";
import type { ExerciseStat } from "@/components/exercise-library";
import { ExerciseMotionDemo } from "@/components/exercise-motion";
import { termDisplayName } from "@/lib/muscle-explorer";
import {
  buildSession,
  SESSION_DURATIONS,
  swapSessionPick,
  type SessionPick,
} from "@/lib/session-builder";
import {
  Button,
  EmptyState,
  IconButton,
  ListGroup,
  ListRow,
  SegmentedControl,
  Sheet,
} from "@/components/ui";

export function SessionBuilderModal({
  terms,
  catalog,
  stats,
  favIds,
  equipment,
  onlyMyGym,
  pending,
  onInspectExercise,
  onStartWorkout,
  onSaveAsRoutine,
  onClose,
}: {
  terms: string[];
  catalog: CatalogExercise[];
  stats: Record<string, ExerciseStat>;
  favIds: string[];
  equipment: string[];
  onlyMyGym: boolean;
  pending: boolean;
  onInspectExercise: (ex: CatalogExercise) => void;
  onStartWorkout: (picks: SessionPick[], title: string) => void;
  onSaveAsRoutine: (picks: SessionPick[], title: string) => void;
  onClose: () => void;
}) {
  const [minutes, setMinutes] = useState<number>(40);
  const [seed, setSeed] = useState<number>(1);
  const [swaps, setSwaps] = useState<Array<[number, number]>>([]);

  const session = useMemo(() => {
    let out = buildSession({
      catalog,
      terms,
      minutes,
      seed,
      stats,
      favIds,
      equipment,
      onlyMyGym,
    });
    for (const [idx, sd] of swaps) {
      out = swapSessionPick(
        { catalog, stats, favIds, equipment, onlyMyGym },
        out,
        idx,
        sd,
      );
    }
    return out;
  }, [catalog, terms, minutes, seed, swaps, stats, favIds, equipment, onlyMyGym]);

  const title = terms.map(termDisplayName).join(" + ") || "Custom";
  const empty = session.picks.length === 0;

  const shuffle = () => {
    setSwaps([]);
    setSeed((s) => s + 1);
  };

  const swapOne = (index: number) => {
    setSwaps((cur) => [...cur, [index, seed * 31 + cur.length + 7]]);
  };

  return (
    <Sheet open onClose={onClose} title={`Session: ${title}`}>
      <div className="space-y-5">
        <p className="text-[15px] text-[var(--token-text-secondary)]">
          {session.profileLabel
            ? `${session.profileLabel} equipment`
            : "All equipment"}
        </p>

        <SegmentedControl
          label="Session duration"
          value={String(minutes)}
          onChange={(val) => {
            setSwaps([]);
            setMinutes(Number(val));
          }}
          options={SESSION_DURATIONS.map((m) => ({
            value: String(m),
            label: `${m} min`,
          }))}
        />

        {empty ? (
          <EmptyState
            icon={<Dumbbell className="size-7" aria-hidden="true" />}
            title="No matching exercises"
            line="Try another muscle or turn off the equipment filter."
          />
        ) : (
          <ListGroup>
            {session.picks.map((p, i) => {
              const amount =
                p.mode === "time" ? `${p.sets} × ${p.sec}s` : `${p.sets} × ${p.reps}`;
              const subtitle = p.why.length ? `${amount} · ${p.why[0]}` : amount;
              return (
                <ListRow
                  key={`${p.id}:${i}`}
                  leading={
                    <ExerciseMotionDemo
                      openGymId={p.exercise.openGymId}
                      name={p.exercise.name}
                      size="sm"
                    />
                  }
                  title={p.exercise.name}
                  subtitle={subtitle}
                  onClick={() => onInspectExercise(p.exercise)}
                  trailing={
                    <IconButton
                      type="button"
                      variant="ghost"
                      aria-label={`Swap ${p.exercise.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        swapOne(i);
                      }}
                    >
                      <ArrowLeftRight className="size-4" aria-hidden="true" />
                    </IconButton>
                  }
                />
              );
            })}
          </ListGroup>
        )}

        {!empty && (
          <p className="text-[13px] text-[var(--token-text-secondary)] tabular-nums">
            {session.minutes} min · {session.picks.length}{" "}
            {session.picks.length === 1 ? "exercise" : "exercises"}
          </p>
        )}

        <div className="space-y-2.5">
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            disabled={empty || pending}
            loading={pending}
            onClick={() => onStartWorkout(session.picks, `Session for ${title}`)}
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            Start
          </Button>

          <div className="grid grid-cols-2 gap-2.5">
            <Button type="button" variant="secondary" size="md" onClick={shuffle}>
              <Shuffle className="size-4" aria-hidden="true" />
              Shuffle
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={empty || pending}
              onClick={() => onSaveAsRoutine(session.picks, title)}
            >
              <Bookmark className="size-4" aria-hidden="true" />
              Save
            </Button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
