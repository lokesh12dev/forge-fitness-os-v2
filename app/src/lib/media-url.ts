export function getExerciseMediaUrls(exerciseId?: string): {
  clipUrl: string | null;
  stillUrl: string | null;
} {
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
