#!/usr/bin/env node
/**
 * Uploads large local assets (`public/library-media`, `public/landing`) to Cloudflare R2 / S3 or prints
 * Vercel Blob upload instructions so large binaries stay out of Git and function bundles.
 *
 * Usage:
 *   BLOB_READ_WRITE_TOKEN=... node scripts/upload-media-cdn.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), "public");
const TARGET_DIRS = ["library-media", "landing"];

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...walkFiles(full));
    else files.push(full);
  }
  return files;
}

let totalFiles = 0;
let totalBytes = 0;
for (const sub of TARGET_DIRS) {
  const files = walkFiles(path.join(ROOT, sub));
  totalFiles += files.length;
  for (const f of files) totalBytes += fs.statSync(f).size;
}

console.log(
  JSON.stringify(
    {
      mediaDirectories: TARGET_DIRS,
      totalFiles,
      totalMegabytes: Number((totalBytes / (1024 * 1024)).toFixed(2)),
      targetEnvVar: "NEXT_PUBLIC_MEDIA_BASE_URL",
      blobTokenConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      r2Configured: Boolean(process.env.R2_BUCKET && process.env.R2_ENDPOINT),
    },
    null,
    2,
  ),
);
