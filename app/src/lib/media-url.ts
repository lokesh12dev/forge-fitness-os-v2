const originalDemos = new Map([
  ["barbell bench press", "bench-press"],
  ["back squat", "back-squat"],
  ["barbell back squat", "back-squat"],
  ["conventional deadlift", "deadlift"],
  ["barbell deadlift", "deadlift"],
  ["push up", "push-up"],
]);

export function getExerciseMediaUrls(exerciseId?: string, name?: string): {
  clipUrl: string | null;
  stillUrl: string | null;
} {
  const normalized = name?.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() ?? "";
  const original = originalDemos.get(normalized);
  if (original) return { clipUrl: `/forge-demos/${original}.mp4`, stillUrl: `/forge-demos/${original}.webp` };

  // Configure only a publisher-controlled origin containing cleared media.
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base || !exerciseId || !/^[a-z0-9_-]+$/i.test(exerciseId)) {
    return { clipUrl: null, stillUrl: null };
  }
  try {
    if (new URL(base).protocol !== "https:") return { clipUrl: null, stillUrl: null };
  } catch {
    return { clipUrl: null, stillUrl: null };
  }
  return {
    clipUrl: `${base}/library-media/clip/${exerciseId}.mp4`,
    stillUrl: `${base}/library-media/still/${exerciseId}.webp`,
  };
}
