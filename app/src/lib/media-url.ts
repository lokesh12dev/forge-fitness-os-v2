/**
 * Resolves media asset URLs against optional CDN / Vercel Blob / Cloudflare R2 base URL.
 * Defaults to the GitHub Pages CDN so exercise videos work on Vercel without
 * any extra env-var configuration. Override with NEXT_PUBLIC_MEDIA_BASE_URL.
 */
const DEFAULT_CDN = "https://lokesh12dev.github.io/forge-fitness-media";

export function getMediaBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.trim();
  if (raw) return raw.replace(/\/+$/, "");
  // In local dev public/ folder is served directly — only use CDN on remote deploys.
  if (typeof window === "undefined") {
    // Server-side: use CDN unless we're running locally
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      "";
    if (appUrl.includes("localhost") || appUrl.includes("127.0.0.1")) return "";
    return DEFAULT_CDN;
  }
  // Client-side: use CDN when not on localhost
  if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
    return "";
  }
  return DEFAULT_CDN;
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
