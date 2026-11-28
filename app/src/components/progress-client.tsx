"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Scale, Trophy } from "lucide-react";
import {
  Button,
  ChartFrame,
  EmptyState,
  Input,
  ListGroup,
  ListRow,
  SegmentedControl,
  Sheet,
  Toast,
} from "@/components/ui";
import { quickLogWeight } from "@/app/actions";

type ProgressTab = "strength" | "volume" | "weight" | "body";

export interface ProgressClientProps {
  weeks: Array<{ label: string; volume: number; sessions: number }>;
  currentWeekVolume: number;
  volumeDeltaPct: number | null;
  totalWorkouts: number;
  lifts: Array<{ id: string; label: string; e1rmKg: number; reps: number; weightKg: number }>;
  recentPrs: Array<{ id: string; name: string; e1rmKg: number; reps: number }>;
  weightPoints: Array<{ date: string; label: string; weightKg: number }>;
  latestWeightKg: number | null;
  weightDeltaKg: number | null;
  muscles: Array<{ muscle: string; label: string; volumeKg: number }>;
}

export function ProgressClient(props: ProgressClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<ProgressTab>("volume");
  const [weightSheetOpen, setWeightSheetOpen] = useState(false);
  const [weightInput, setWeightInput] = useState(
    props.latestWeightKg != null && props.latestWeightKg > 0 ? String(props.latestWeightKg) : "70",
  );
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<string | null>(null);

  const hasVolume = props.weeks.some((w) => w.volume > 0);
  const maxWeekVol = Math.max(...props.weeks.map((w) => w.volume), 1);

  const maxLift = Math.max(...props.lifts.map((l) => l.e1rmKg), 1);
  const topLift = props.lifts.reduce<(typeof props.lifts)[number] | null>(
    (best, cur) => (!best || cur.e1rmKg > best.e1rmKg ? cur : best),
    null,
  );

  const validWeights = props.weightPoints.filter((p) => p.weightKg > 0);
  const minW = validWeights.length ? Math.min(...validWeights.map((p) => p.weightKg)) : 0;
  const maxW = validWeights.length ? Math.max(...validWeights.map((p) => p.weightKg)) : 1;
  const spanW = Math.max(1, maxW - minW);

  const maxMuscleVol = Math.max(...props.muscles.map((m) => m.volumeKg), 1);
  const totalMuscleVol = props.muscles.reduce((sum, m) => sum + m.volumeKg, 0);

  function saveWeight() {
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 30 || val > 300) return;
    startTransition(async () => {
      await quickLogWeight(val);
      setWeightSheetOpen(false);
      setToast("Weight logged");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 pt-2">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
          Progress
        </h1>
        <Button variant="secondary" onClick={() => setWeightSheetOpen(true)}>
          <Scale className="size-4" aria-hidden="true" />
          <span>Log</span>
        </Button>
      </header>

      <SegmentedControl
        label="Progress metric"
        value={tab}
        onChange={setTab}
        options={[
          { value: "strength", label: "Strength" },
          { value: "volume", label: "Volume" },
          { value: "weight", label: "Weight" },
          { value: "body", label: "Body" },
        ]}
        className="w-full"
      />

      {/* Single Primary Chart controlled by SegmentedControl */}
      {tab === "strength" && (
        <ChartFrame
          title="Estimated 1RM"
          value={topLift ? topLift.e1rmKg : "—"}
          unit={topLift ? "kg" : undefined}
          delta={topLift ? topLift.label : undefined}
          empty={
            props.lifts.length === 0 ? (
              <EmptyState
                title="No lift records yet"
                line="Log working sets to track estimated 1RM."
                actionLabel="Start"
                href="/app/train"
              />
            ) : undefined
          }
        >
          <div className="flex h-40 items-end gap-3 pt-4">
            {props.lifts.map((lift, idx) => {
              const pct = Math.max(12, Math.round((lift.e1rmKg / maxLift) * 100));
              const isBest = topLift?.id === lift.id;
              return (
                <div key={lift.id + idx} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[length:var(--font-caption-size)] font-semibold tabular-nums text-fg">
                    {lift.e1rmKg} kg
                  </span>
                  <div className="flex h-24 w-full items-end">
                    <div
                      className={
                        isBest
                          ? "w-full rounded-t-[8px] bg-accent-fill"
                          : "w-full rounded-t-[8px] bg-surface-raised"
                      }
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="truncate max-w-full text-[length:var(--font-caption-size)] text-fg-secondary">
                    {lift.label.split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </ChartFrame>
      )}

      {tab === "volume" && (
        <ChartFrame
          title="Weekly Volume"
          value={hasVolume ? props.currentWeekVolume.toLocaleString("en-IN") : "—"}
          unit={hasVolume ? "kg" : undefined}
          delta={
            hasVolume
              ? props.volumeDeltaPct !== null
                ? `${props.volumeDeltaPct >= 0 ? "+" : ""}${props.volumeDeltaPct}%`
                : `${props.totalWorkouts} ${props.totalWorkouts === 1 ? "session" : "sessions"}`
              : undefined
          }
          deltaTone={
            !hasVolume || props.volumeDeltaPct === null
              ? "neutral"
              : props.volumeDeltaPct >= 0
                ? "success"
                : "danger"
          }
          empty={
            !hasVolume ? (
              <EmptyState
                title="No sessions yet"
                line="Complete a workout to chart weekly volume."
                actionLabel="Start"
                href="/app/train"
              />
            ) : undefined
          }
        >
          <div className="flex h-40 items-end gap-2 pt-4">
            {props.weeks.slice(-6).map((w, idx, arr) => {
              const pct = w.volume > 0 ? Math.max(10, Math.round((w.volume / maxWeekVol) * 100)) : 4;
              const isLatest = idx === arr.length - 1;
              return (
                <div key={w.label + idx} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <span className="truncate max-w-full text-[length:var(--font-caption-size)] font-semibold tabular-nums text-fg-secondary">
                    {w.volume > 0 ? (w.volume >= 1000 ? `${(w.volume / 1000).toFixed(1)}t` : w.volume) : "—"}
                  </span>
                  <div className="flex h-24 w-full items-end">
                    <div
                      className={
                        isLatest && w.volume > 0
                          ? "w-full rounded-t-[8px] bg-accent-fill"
                          : "w-full rounded-t-[8px] bg-surface-raised"
                      }
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="truncate max-w-full text-[length:var(--font-caption-size)] text-fg-secondary tabular-nums">
                    {w.label}
                  </span>
                </div>
              );
            })}
          </div>
        </ChartFrame>
      )}

      {tab === "weight" && (
        <ChartFrame
          title="Body Weight"
          value={props.latestWeightKg && props.latestWeightKg > 0 ? props.latestWeightKg : "—"}
          unit={props.latestWeightKg && props.latestWeightKg > 0 ? "kg" : undefined}
          delta={
            props.weightDeltaKg !== null && props.weightDeltaKg !== 0
              ? `${props.weightDeltaKg > 0 ? "+" : ""}${props.weightDeltaKg} kg`
              : undefined
          }
          deltaTone="neutral"
          empty={
            validWeights.length === 0 ? (
              <EmptyState
                title="No weigh-ins yet"
                line="Log your morning weight to see the trend."
                actionLabel="Log"
                onAction={() => setWeightSheetOpen(true)}
              />
            ) : undefined
          }
        >
          <div className="flex h-40 items-end gap-2 pt-4">
            {validWeights.slice(-8).map((pt, idx, arr) => {
              const pct = maxW === minW ? 55 : Math.max(20, Math.round(((pt.weightKg - minW) / spanW) * 75 + 20));
              const isLatest = idx === arr.length - 1;
              return (
                <div key={pt.date} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[length:var(--font-caption-size)] font-semibold tabular-nums text-fg">
                    {pt.weightKg}
                  </span>
                  <div className="flex h-24 w-full items-end">
                    <div
                      className={
                        isLatest
                          ? "w-full rounded-t-[8px] bg-accent-fill"
                          : "w-full rounded-t-[8px] bg-surface-raised"
                      }
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[length:var(--font-caption-size)] text-fg-secondary tabular-nums whitespace-nowrap">
                    {pt.label}
                  </span>
                </div>
              );
            })}
          </div>
        </ChartFrame>
      )}

      {tab === "body" && (
        <ChartFrame
          title="28-Day Focus"
          value={totalMuscleVol > 0 ? totalMuscleVol.toLocaleString("en-IN") : "—"}
          unit={totalMuscleVol > 0 ? "kg" : undefined}
          empty={
            props.muscles.length === 0 ? (
              <EmptyState
                title="No muscle volume yet"
                line="Finish a workout to see muscle distribution."
                actionLabel="Start"
                href="/app/train"
              />
            ) : undefined
          }
        >
          <div className="flex h-40 items-end gap-2 pt-4">
            {props.muscles.map((m, idx) => {
              const pct = Math.max(12, Math.round((m.volumeKg / maxMuscleVol) * 100));
              return (
                <div key={m.muscle} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[length:var(--font-caption-size)] font-semibold tabular-nums text-fg-secondary">
                    {m.volumeKg >= 1000 ? `${(m.volumeKg / 1000).toFixed(1)}t` : m.volumeKg}
                  </span>
                  <div className="flex h-24 w-full items-end">
                    <div
                      className={
                        idx === 0
                          ? "w-full rounded-t-[8px] bg-accent-fill"
                          : "w-full rounded-t-[8px] bg-surface-raised"
                      }
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="truncate max-w-full text-[length:var(--font-caption-size)] text-fg-secondary">
                    {m.label.split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </ChartFrame>
      )}

      {/* Personal Records Grouped List */}
      {(props.lifts.length > 0 || props.recentPrs.length > 0) && (
        <ListGroup title="Personal Records">
          {(props.lifts.length > 0 ? props.lifts : props.recentPrs).map((row) => (
            <ListRow
              key={row.id}
              title={"label" in row ? row.label : row.name}
              subtitle={`${row.reps} reps`}
              leading={<Trophy className="size-5 text-fg-secondary" aria-hidden="true" />}
              trailing={`${row.e1rmKg} kg`}
            />
          ))}
        </ListGroup>
      )}

      {/* Log Weight Sheet */}
      <Sheet open={weightSheetOpen} onClose={() => setWeightSheetOpen(false)} title="Log Weight">
        <div className="space-y-5">
          <Input
            label="Weight (kg)"
            type="number"
            inputMode="decimal"
            step="0.1"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
          />
          <Button variant="primary" size="lg" fullWidth loading={pending} onClick={saveWeight}>
            Save
          </Button>
        </div>
      </Sheet>

      <Toast message={toast} tone="success" onDismiss={() => setToast(null)} />
    </div>
  );
}
