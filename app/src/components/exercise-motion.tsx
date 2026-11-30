"use client";

import { useEffect, useState } from "react";
import { Camera, Dumbbell, Play } from "lucide-react";
import { getExerciseMediaUrls } from "@/lib/media-url";
import { cn } from "@/lib/utils";

export function ExerciseMotionDemo({
  openGymId,
  name,
  customMedia,
  showingOwn = false,
  onToggleOwn,
  size = "sm",
  className,
}: {
  openGymId?: string;
  pattern?: string;
  equipment?: string;
  primaryMuscle?: string;
  secondaryMuscles?: string[];
  muscleWeights?: Record<string, number>;
  name?: string;
  customMedia?: { kind: "image" | "video"; dataUrl: string } | null;
  showingOwn?: boolean;
  onToggleOwn?: () => void;
  size?: "sm" | "lg";
  interactive?: boolean;
  className?: string;
}) {
  const [clipFailed, setClipFailed] = useState(false);
  const [stillFailed, setStillFailed] = useState(false);

  useEffect(() => {
    setClipFailed(false);
    setStillFailed(false);
  }, [openGymId, name]);

  const { clipUrl: clipSrc, stillUrl: stillSrc } = getExerciseMediaUrls(openGymId, name);

  // User-uploaded custom photo/video override
  if (customMedia && showingOwn) {
    return (
      <div
        className={cn(
          "relative overflow-hidden border border-black/15 bg-black",
          size === "lg" ? "h-[240px] w-full rounded-2xl p-2 sm:h-[280px]" : "size-12 shrink-0 rounded-xl",
          className,
        )}
      >
        {customMedia.kind === "video" ? (
          <video
            src={customMedia.dataUrl}
            loop
            muted
            playsInline
            controls={size === "lg"}
            className="h-full w-full object-contain"
          />
        ) : (
          <img
            src={customMedia.dataUrl}
            alt={name ?? "Exercise demonstration"}
            className="h-full w-full object-contain"
          />
        )}
        {onToggleOwn && size === "lg" && (
          <button
            type="button"
            onClick={onToggleOwn}
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm hover:bg-black"
          >
            <Play className="size-3" /> Animation
          </button>
        )}
      </div>
    );
  }

  // List/grid thumbnail: OpenGym <Thumb /> using crisp WebP still
  if (size === "sm") {
    if (!stillSrc || stillFailed) {
      return (
        <div
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-xl bg-panel-2 text-mist",
            className,
          )}
        >
          <Dumbbell className="size-5" />
        </div>
      );
    }
    return (
      <div
        className={cn(
          "size-12 shrink-0 overflow-hidden rounded-xl bg-white",
          className,
        )}
      >
        <img
          src={stillSrc}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setStillFailed(true)}
          className="h-full w-full select-none object-contain"
        />
      </div>
    );
  }

  return (
    <div className={cn(
      "relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-[var(--radius-card)] bg-surface-raised",
      className,
    )}>
      {clipSrc && !clipFailed ? (
        <video
          key={clipSrc}
          src={clipSrc}
          poster={stillSrc && !stillFailed ? stillSrc : undefined}
          controls
          preload="metadata"
          loop
          muted
          playsInline
          aria-label={name ? name + " video demonstration" : "Exercise video demonstration"}
          onError={() => setClipFailed(true)}
          className="h-full w-full object-contain"
        />
      ) : stillSrc && !stillFailed ? (
        <img src={stillSrc} alt={name ?? "Exercise demonstration"} decoding="async"
          onError={() => setStillFailed(true)} className="h-full w-full object-contain" />
      ) : (
        <div className="flex flex-col items-center gap-2 text-fg-secondary">
          <Dumbbell className="size-8" aria-hidden="true" />
          <span>Video unavailable</span>
        </div>
      )}
      {customMedia && onToggleOwn && (
        <button type="button" onClick={onToggleOwn}
          className="absolute right-3 top-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-3 text-fg">
          <Camera className="size-4" aria-hidden="true" /> Your media
        </button>
      )}
    </div>
  );
}
