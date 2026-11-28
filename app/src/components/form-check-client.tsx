"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  FlipHorizontal2,
  History,
  Play,
  Square,
  Upload,
} from "lucide-react";
import { Button, IconButton, ListGroup, ListRow, SegmentedControl, Sheet, Toast } from "@/components/ui";
import {
  FormCheckTracker,
  generateSimulatedPoseFrame,
  LIFT_SPECS,
  POSE_CONNECTIONS,
  POSE_IDX,
  type CameraAngle,
  type FrameAnalysis,
  type LiftKey,
  type PoseLandmark,
  type SetAnalysisReport,
} from "@/lib/form-check/biomechanics";

type InputMode = "camera" | "video" | "simulator";

interface SavedFormCheckItem {
  id: string;
  lift: LiftKey;
  reps: number;
  score: number;
  verdict: string;
  createdAt: number;
}

interface PoseLandmarkerInstance {
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number,
  ) => { landmarks?: PoseLandmark[][] };
  close?: () => void;
}

function drawSkeletonOverlay(
  canvas: HTMLCanvasElement,
  analysis: FrameAnalysis,
  mirrored: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const mapX = (nx: number) => (mirrored ? (1 - nx) * w : nx * w);
  const mapY = (ny: number) => ny * h;

  if (analysis.barPathPoints.length > 1) {
    ctx.save();
    ctx.beginPath();
    analysis.barPathPoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(mapX(pt.x), mapY(pt.y));
      else ctx.lineTo(mapX(pt.x), mapY(pt.y));
    });
    ctx.strokeStyle = "rgba(48, 209, 88, 0.85)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }

  const lms = analysis.smoothedLandmarks;
  if (!lms.length) return;
  const faultSet = new Set(analysis.faultJoints);

  ctx.save();
  for (const [a, b] of POSE_CONNECTIONS) {
    const lmA = lms[a];
    const lmB = lms[b];
    if (!lmA || !lmB) continue;
    if ((lmA.visibility ?? 1) < 0.35 || (lmB.visibility ?? 1) < 0.35) continue;
    const isFault = faultSet.has(a) || faultSet.has(b);
    ctx.strokeStyle = isFault ? "#FF8A84" : "#0A84FF";
    ctx.lineWidth = isFault ? 4 : 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(mapX(lmA.x), mapY(lmA.y));
    ctx.lineTo(mapX(lmB.x), mapY(lmB.y));
    ctx.stroke();
  }

  const joints = [
    POSE_IDX.NOSE,
    POSE_IDX.LEFT_SHOULDER,
    POSE_IDX.RIGHT_SHOULDER,
    POSE_IDX.LEFT_ELBOW,
    POSE_IDX.RIGHT_ELBOW,
    POSE_IDX.LEFT_WRIST,
    POSE_IDX.RIGHT_WRIST,
    POSE_IDX.LEFT_HIP,
    POSE_IDX.RIGHT_HIP,
    POSE_IDX.LEFT_KNEE,
    POSE_IDX.RIGHT_KNEE,
    POSE_IDX.LEFT_ANKLE,
    POSE_IDX.RIGHT_ANKLE,
  ];
  for (const idx of joints) {
    const lm = lms[idx];
    if (!lm || (lm.visibility ?? 1) < 0.35) continue;
    const isFault = faultSet.has(idx);
    ctx.beginPath();
    ctx.arc(mapX(lm.x), mapY(lm.y), 5, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isFault ? "#FF8A84" : "#0A84FF";
    ctx.stroke();
  }
  ctx.restore();
}

export function FormCheckStudio({ initialLift = "squat" }: { initialLift?: LiftKey }) {
  const [lift, setLift] = useState<LiftKey>(initialLift);
  const [mode, setMode] = useState<InputMode>("camera");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [status, setStatus] = useState<"idle" | "tracking" | "done">("idle");
  const [liveFrame, setLiveFrame] = useState<FrameAnalysis | null>(null);
  const [report, setReport] = useState<SetAnalysisReport | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<SavedFormCheckItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarkerInstance | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const workerBusyRef = useRef<boolean>(false);
  const workerReadyRef = useRef<boolean>(false);
  const trackerRef = useRef<FormCheckTracker>(new FormCheckTracker(initialLift, "Side"));
  const rafRef = useRef<number | null>(null);
  const videoUrlRef = useRef<string | null>(null);

  const angle: CameraAngle = "Side";

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/form-check", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { sessions?: SavedFormCheckItem[] };
      setHistory(data.sessions ?? []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory]);

  const stopAll = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
        videoUrlRef.current = null;
      }
      videoRef.current.removeAttribute("src");
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAll();
      workerRef.current?.postMessage({ type: "close" });
      workerRef.current?.terminate();
      workerRef.current = null;
      landmarkerRef.current?.close?.();
    };
  }, [stopAll]);

  const ensurePose = useCallback(async (): Promise<PoseLandmarkerInstance | null> => {
    if (workerRef.current && workerReadyRef.current) return null;
    if (
      typeof Worker !== "undefined" &&
      typeof createImageBitmap !== "undefined" &&
      !workerRef.current
    ) {
      try {
        const w = new Worker(new URL("../lib/form-check/pose.worker.ts", import.meta.url));
        const ready = await new Promise<boolean>((resolve) => {
          const timer = window.setTimeout(() => resolve(false), 8000);
          w.onmessage = (ev: MessageEvent<{ type: string; ok?: boolean }>) => {
            if (ev.data.type === "ready") {
              window.clearTimeout(timer);
              resolve(Boolean(ev.data.ok));
            }
          };
          w.onerror = () => {
            window.clearTimeout(timer);
            resolve(false);
          };
          w.postMessage({ type: "init" });
        });
        if (ready) {
          workerRef.current = w;
          workerReadyRef.current = true;
          return null;
        }
        w.terminate();
      } catch {
        /* fallback to main-thread landmarker */
      }
    }
    if (landmarkerRef.current) return landmarkerRef.current;
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");
      let instance: PoseLandmarkerInstance;
      try {
        instance = (await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: "/mediapipe/models/pose_landmarker_lite.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
        })) as unknown as PoseLandmarkerInstance;
      } catch {
        instance = (await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: "/mediapipe/models/pose_landmarker_lite.task",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
        })) as unknown as PoseLandmarkerInstance;
      }
      landmarkerRef.current = instance;
      return instance;
    } catch {
      setToast("Camera unavailable on this device. Running demo.");
      return null;
    }
  }, []);

  const runVideoLoop = useCallback(
    (mirrored: boolean) => {
      let lastTime = -1;
      const tick = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const lm = landmarkerRef.current;
        if (!video || !canvas || video.readyState < 2) {
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
        }
        const now = performance.now();
        if (workerRef.current && workerReadyRef.current && video.currentTime !== lastTime && !workerBusyRef.current) {
          lastTime = video.currentTime;
          workerBusyRef.current = true;
          const worker = workerRef.current;
          worker.onmessage = (ev: MessageEvent<{ type: string; landmarks?: PoseLandmark[] | null }>) => {
            if (ev.data.type === "result") {
              workerBusyRef.current = false;
              const pts = ev.data.landmarks;
              if (pts && pts.length >= 29) {
                const analysis = trackerRef.current.processFrame(pts, performance.now());
                if (canvasRef.current) drawSkeletonOverlay(canvasRef.current, analysis, mirrored);
                setLiveFrame(analysis);
              }
            }
          };
          createImageBitmap(video)
            .then((bitmap) => {
              worker.postMessage({ type: "frame", bitmap, timestampMs: now }, [bitmap]);
            })
            .catch(() => {
              workerBusyRef.current = false;
            });
        } else if (lm && video.currentTime !== lastTime) {
          lastTime = video.currentTime;
          const res = lm.detectForVideo(video, now);
          const pts = res.landmarks?.[0];
          if (pts && pts.length >= 29) {
            const analysis = trackerRef.current.processFrame(pts, now);
            drawSkeletonOverlay(canvas, analysis, mirrored);
            setLiveFrame(analysis);
          }
        }
        if (video.ended) {
          const finalReport = trackerRef.current.finalizeSet();
          setReport(finalReport);
          setStatus("done");
          setSheetOpen(true);
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [],
  );

  function startDemoPose() {
    stopAll();
    setMode("simulator");
    setReport(null);
    trackerRef.current.reset(lift, angle);
    setStatus("tracking");
    let frame = 0;
    const maxFrames = 140;

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 720;
      canvas.height = 960;
    }

    const step = () => {
      const pts = generateSimulatedPoseFrame(lift, (frame % 40) / 40);
      const analysis = trackerRef.current.processFrame(pts, performance.now());
      if (canvasRef.current) {
        drawSkeletonOverlay(canvasRef.current, analysis, false);
      }
      setLiveFrame(analysis);
      frame += 1;
      if (frame >= maxFrames) {
        const finalReport = trackerRef.current.finalizeSet();
        setReport(finalReport);
        setStatus("done");
        setSheetOpen(true);
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }

  async function startCamera(nextFacing: "user" | "environment" = facingMode) {
    stopAll();
    setReport(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      startDemoPose();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setMode("camera");
      setFacingMode(nextFacing);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const lm = await ensurePose();
      if (!lm) {
        startDemoPose();
        return;
      }
      trackerRef.current.reset(lift, angle);
      setStatus("tracking");
      runVideoLoop(nextFacing === "user");
    } catch {
      setToast("Camera access denied. Running private demo pose.");
      startDemoPose();
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    stopAll();
    setReport(null);
    const url = URL.createObjectURL(file);
    videoUrlRef.current = url;
    setMode("video");
    if (videoRef.current) {
      videoRef.current.src = url;
      videoRef.current.loop = false;
      await videoRef.current.play();
    }
    const lm = await ensurePose();
    if (!lm) return;
    trackerRef.current.reset(lift, angle);
    setStatus("tracking");
    runVideoLoop(false);
  }

  function handleStop() {
    stopAll();
    const finalReport = trackerRef.current.finalizeSet();
    setReport(finalReport);
    setStatus("done");
    setSheetOpen(true);
  }

  async function saveResult() {
    if (!report) return;
    setSaving(true);
    try {
      const res = await fetch("/api/form-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lift,
          angle,
          mode,
          reps: report.reps,
          score: report.score,
          verdict: report.verdict,
          metrics: report.metrics,
          issues: report.issues,
          repBreakdown: report.repBreakdown,
          attachToActiveWorkout: true,
        }),
      });
      if (res.ok) {
        setToast("Saved");
        setSheetOpen(false);
        await fetchHistory();
      }
    } finally {
      setSaving(false);
    }
  }

  const liveScore = report
    ? report.score
    : liveFrame
      ? liveFrame.activeCueSeverity === "fault"
        ? 72
        : liveFrame.activeCueSeverity === "warn"
          ? 84
          : 95
      : null;
  const spec = LIFT_SPECS[lift];

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-canvas text-fg">
      {/* Full-Screen Camera + Skeleton Layer */}
      <video
        ref={videoRef}
        playsInline
        muted
        className="absolute inset-0 h-full w-full object-cover"
        style={{ transform: mode === "camera" && facingMode === "user" ? "scaleX(-1)" : undefined }}
      />
      <canvas
        ref={canvasRef}
        aria-label="Live pose skeleton overlay"
        className="absolute inset-0 h-full w-full object-contain pointer-events-none"
      />

      {/* Minimal Top Overlay: Back, Single Score Pill, History */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-5 pt-5">
        <Link
          href="/app/train"
          aria-label="Back to Train"
          className="inline-grid size-11 min-h-11 min-w-11 place-items-center rounded-full bg-surface/90 text-fg backdrop-blur-xl shadow-[var(--shadow-floating)]"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </Link>

        <div className="inline-flex min-h-11 items-center gap-3 rounded-full bg-surface/90 px-5 backdrop-blur-xl shadow-[var(--shadow-floating)]">
          <span className="text-[length:var(--font-body-size)] font-semibold text-fg">
            {spec.label}
          </span>
          {liveScore !== null && (
            <span className="tabular-nums text-[length:var(--font-heading-size)] font-bold text-accent-text">
              {Math.round(liveScore)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <IconButton
            aria-label="Flip camera"
            variant="surface"
            onClick={() => {
              const next = facingMode === "user" ? "environment" : "user";
              setFacingMode(next);
              if (status === "tracking" && mode === "camera") void startCamera(next);
            }}
          >
            <FlipHorizontal2 className="size-5" aria-hidden="true" />
          </IconButton>
          <IconButton
            aria-label="Form check history"
            variant="surface"
            onClick={() => setHistoryOpen(true)}
          >
            <History className="size-5" aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      {/* Center prompt only when idle */}
      {status === "idle" && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <Camera className="mb-3 size-10 text-accent-text" aria-hidden="true" />
          <p className="text-[length:var(--font-heading-size)] font-semibold text-fg">
            {spec.label}
          </p>
          <p className="mt-1 text-[length:var(--font-caption-size)] text-fg-secondary">
            Runs on this device. Nothing uploaded.
          </p>
        </div>
      )}

      {/* Minimal Floating Bottom Dock */}
      <footer className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-lg px-5 pb-6">
        <div className="space-y-4 rounded-[var(--radius-sheet)] bg-surface/92 p-4 backdrop-blur-xl shadow-[var(--shadow-floating)]">
          <SegmentedControl
            label="Select lift"
            value={lift}
            onChange={(next) => {
              setLift(next);
              trackerRef.current.reset(next, angle);
            }}
            options={[
              { value: "squat", label: "Squat" },
              { value: "deadlift", label: "Deadlift" },
              { value: "bench", label: "Bench" },
              { value: "ohp", label: "Press" },
            ]}
            className="w-full"
          />

          <div className="flex items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
            <IconButton
              aria-label="Upload lifting video"
              variant="surface"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="size-5" aria-hidden="true" />
            </IconButton>

            {status === "tracking" ? (
              <Button variant="danger" size="lg" fullWidth onClick={handleStop}>
                <Square className="size-4 fill-current" aria-hidden="true" />
                <span>Stop</span>
              </Button>
            ) : (
              <>
                <Button variant="primary" size="lg" className="flex-1" onClick={() => void startCamera()}>
                  <Play className="size-4 fill-current" aria-hidden="true" />
                  <span>Start</span>
                </Button>
                <Button variant="secondary" size="lg" onClick={startDemoPose}>
                  Demo
                </Button>
              </>
            )}
          </div>
        </div>
      </footer>

      {/* Result Sheet */}
      <Sheet open={sheetOpen && Boolean(report)} onClose={() => setSheetOpen(false)} title={spec.label}>
        {report && (
          <div className="space-y-6">
            <div className="flex items-baseline justify-between">
              <span className="tabular-nums text-[length:var(--font-display-size)] font-bold leading-none text-fg">
                {Math.round(report.score)}
              </span>
              <span className="text-[length:var(--font-body-size)] text-fg-secondary tabular-nums">
                {report.reps} reps
              </span>
            </div>

            <p className="text-[length:var(--font-body-size)] text-fg">{report.verdict}</p>

            {report.issues.length > 0 && (
              <ListGroup title="Focus">
                {report.issues.slice(0, 2).map((issue, idx) => (
                  <ListRow key={idx} title={issue.title} subtitle={issue.cue} />
                ))}
              </ListGroup>
            )}

            <Button variant="primary" size="lg" fullWidth loading={saving} onClick={() => void saveResult()}>
              Save
            </Button>
          </div>
        )}
      </Sheet>

      {/* History Sheet */}
      <Sheet open={historyOpen} onClose={() => setHistoryOpen(false)} title="History">
        {history.length > 0 ? (
          <ListGroup>
            {history.slice(0, 8).map((item) => (
              <ListRow
                key={item.id}
                title={LIFT_SPECS[item.lift]?.label ?? item.lift}
                subtitle={`${item.reps} reps`}
                trailing={String(Math.round(item.score))}
              />
            ))}
          </ListGroup>
        ) : (
          <p className="text-[length:var(--font-body-size)] text-fg-secondary">
            No saved form checks yet.
          </p>
        )}
      </Sheet>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
