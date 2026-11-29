"use client";

import { useEffect, useState, useTransition } from "react";
import { Upload, Video, Check, Trash2 } from "lucide-react";
import { Button, ListGroup, ListRow, SegmentedControl, EmptyState, Toast } from "@/components/ui";

export type FormReviewSessionRow = {
  id: string;
  lift: string;
  angle: string;
  mode: string;
  reps: number;
  score: number;
  verdict: string;
  createdAt: string;
};

const LIFTS = [
  { value: "squat", label: "Squat" },
  { value: "deadlift", label: "Deadlift" },
  { value: "bench", label: "Bench" },
  { value: "ohp", label: "Press" },
  { value: "row", label: "Row" },
] as const;

export function FormCheckStudio({
  initialSessions = [],
  initialLift = "squat",
}: {
  initialSessions?: FormReviewSessionRow[];
  initialLift?: string;
}) {
  const [sessions, setSessions] = useState<FormReviewSessionRow[]>(initialSessions);
  const [lift, setLift] = useState<string>(initialLift);
  const [angle, setAngle] = useState<"Side" | "Front">("Side");
  const [clipName, setClipName] = useState<string>("");
  const [retentionDays, setRetentionDays] = useState<string>("30");
  const [note, setNote] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (initialSessions.length > 0) return;
    let active = true;
    fetch("/api/form-check")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { sessions?: FormReviewSessionRow[] } | null) => {
        if (active && data?.sessions) setSessions(data.sessions);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialSessions.length]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setClipName(file.name);
  }

  function handleSubmit() {
    startTransition(async () => {
      try {
        const res = await fetch("/api/form-check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lift,
            angle,
            mode: "video",
            reps: 0,
            score: 0,
            verdict: note.trim() || "Awaiting coach review",
            metrics: [],
            issues: [],
            repBreakdown: [],
          }),
        });
        if (!res.ok) {
          setToast("Could not send clip");
          return;
        }
        const data = (await res.json()) as { id: string };
        setSessions((prev) => [
          {
            id: data.id,
            lift,
            angle,
            mode: "video",
            reps: 0,
            score: 0,
            verdict: "Sent to coach",
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        setClipName("");
        setNote("");
        setToast("Clip sent to coach");
      } catch {
        setToast("Network error");
      }
    });
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/form-check?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== id));
        setToast("Clip removed");
      }
    } catch {
      setToast("Could not remove clip");
    }
  }

  return (
    <div className="mx-auto max-w-[680px] space-y-8 px-5 py-6">
      <header className="space-y-1">
        <h1 className="text-[34px] leading-[40px] font-semibold tracking-tight text-fg">
          Form review
        </h1>
        <p className="text-[15px] leading-[20px] text-fg-secondary">
          Send a private set clip to your human coach.
        </p>
      </header>

      <section className="space-y-4">
        <SegmentedControl
          label="Exercise"
          value={lift}
          onChange={setLift}
          options={LIFTS.map((l) => ({ value: l.value, label: l.label }))}
        />

        <ListGroup>
          <ListRow
            title="Camera angle"
            trailing={
              <SegmentedControl
                label="Camera angle"
                value={angle}
                onChange={(v) => setAngle(v as "Side" | "Front")}
                options={[
                  { value: "Side", label: "Side" },
                  { value: "Front", label: "Front" },
                ]}
              />
            }
          />
          <ListRow
            title="Auto-delete clip"
            trailing={
              <SegmentedControl
                label="Retention"
                value={retentionDays}
                onChange={setRetentionDays}
                options={[
                  { value: "7", label: "7d" },
                  { value: "30", label: "30d" },
                  { value: "90", label: "90d" },
                ]}
              />
            }
          />
          <ListRow
            title={clipName || "Select set video"}
            subtitle="Private by default"
            trailing={
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[15px] font-medium text-accent-text">
                <Upload className="size-4" />
                <span>Choose</span>
                <input
                  type="file"
                  accept="video/*"
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </label>
            }
          />
        </ListGroup>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note for coach"
          className="min-h-[44px] w-full rounded-xl bg-surface px-4 text-[15px] text-fg placeholder:text-fg-secondary focus:outline-none focus:ring-2 focus:ring-accent"
        />

        <Button
          variant="primary"
          className="w-full"
          disabled={isPending}
          onClick={handleSubmit}
        >
          <Video className="size-4" />
          <span>{isPending ? "Sending" : "Send clip"}</span>
        </Button>
      </section>

      <section className="space-y-3">
        <h2 className="text-[17px] leading-[22px] font-semibold text-fg">
          Recent clips
        </h2>
        {sessions.length === 0 ? (
          <EmptyState
            icon={<Check className="size-6" />}
            title="No clips yet"
            line="Upload a set video for coach feedback."
          />
        ) : (
          <ListGroup>
            {sessions.map((s) => (
              <ListRow
                key={s.id}
                title={`${s.lift} · ${s.angle}`}
                subtitle={s.verdict}
                trailing={
                  <button
                    type="button"
                    aria-label="Delete clip"
                    onClick={() => handleDelete(s.id)}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-fg-secondary hover:text-danger"
                  >
                    <Trash2 className="size-4" />
                  </button>
                }
              />
            ))}
          </ListGroup>
        )}
      </section>

      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </div>
  );
}

export const FormCheckClient = FormCheckStudio;
