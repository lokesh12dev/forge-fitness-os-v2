/**
 * CSRF & same-origin request verifier for non-Server-Action state-changing API routes.
 */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function isSameOriginRequest(req: Request): boolean {
  if (SAFE_METHODS.has(req.method.toUpperCase())) return true;

  const secFetchSite = req.headers.get("sec-fetch-site")?.toLowerCase();
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "same-site" && secFetchSite !== "none") {
    return false;
  }

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");

  if (!origin && !referer) {
    // Allow non-browser / direct server/test Request objects that omit Origin & Referer,
    // while rejecting any explicit cross-site Origin/Referer above.
    return !secFetchSite || secFetchSite === "same-origin" || secFetchSite === "none";
  }

  if (!host) {
    // Test / synthetic Request objects often omit Host when instantiating `new Request(url)`
    try {
      const reqOrigin = new URL(req.url).origin;
      if (origin) return origin === reqOrigin;
      if (referer) return new URL(referer).origin === reqOrigin;
    } catch {
      return false;
    }
    return false;
  }

  const allowedHosts = new Set([host.toLowerCase()]);
  if (process.env.NEXT_PUBLIC_APP_URL) {
    try {
      allowedHosts.add(new URL(process.env.NEXT_PUBLIC_APP_URL).host.toLowerCase());
    } catch {
      // ignore invalid URL
    }
  }
  if (process.env.VERCEL_URL) {
    allowedHosts.add(process.env.VERCEL_URL.toLowerCase());
  }

  try {
    if (origin) {
      return allowedHosts.has(new URL(origin).host.toLowerCase());
    }
    if (referer) {
      return allowedHosts.has(new URL(referer).host.toLowerCase());
    }
  } catch {
    return false;
  }

  return false;
}
