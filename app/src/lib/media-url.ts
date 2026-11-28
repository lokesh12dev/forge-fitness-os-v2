/**
 * Resolves media asset URLs against optional CDN / Vercel Blob / Cloudflare R2 base URL.
 * Falls back cleanly to app-relative public paths in local development.
 */
export function getMediaBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.trim();
  return raw ? raw.replace(/\/+$/, "") : "";
}

export function getMediaUrl(assetPath: string): string {
  if (!assetPath) return "";
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const normalized = assetPath.startsWith("/") ? assetPath : `/${assetPath}`;
  const base = getMediaBaseUrl();
  return base ? `${base}${normalized}` : normalized;
}

export function getExerciseMediaUrls(openGymId?: string): {
  clipUrl: string | null;
  stillUrl: string | null;
} {
  if (!openGymId) return { clipUrl: null, stillUrl: null };
  return {
    clipUrl: getMediaUrl(`/library-media/clip/${openGymId}.mp4`),
    stillUrl: getMediaUrl(`/library-media/still/${openGymId}.webp`),
  };
}
