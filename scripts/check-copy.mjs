#!/usr/bin/env node
/**
 * CI Gate: Enforces Part D1 Copy Budget on UI i18n catalogues.
 * - Screen titles <= 3 words
 * - Buttons <= 2 words
 * - Helper lines <= 12 words
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, "packages/ui/src/copy-catalogue.json");

if (!fs.existsSync(CATALOG_PATH)) {
  console.log("check-copy: SKIP (packages/ui/src/copy-catalogue.json not yet created; will enforce from Phase 1)");
  process.exit(0);
}

const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
const allowlist = new Set(catalog.allowlist ?? []);
const violations = [];

function wordCount(str) {
  return String(str).trim().split(/\s+/).filter(Boolean).length;
}

for (const [key, value] of Object.entries(catalog.titles ?? {})) {
  if (!allowlist.has(key) && wordCount(value) > 3) {
    violations.push(`title "${key}" exceeds 3 words (${wordCount(value)}): "${value}"`);
  }
}
for (const [key, value] of Object.entries(catalog.buttons ?? {})) {
  if (!allowlist.has(key) && wordCount(value) > 2) {
    violations.push(`button "${key}" exceeds 2 words (${wordCount(value)}): "${value}"`);
  }
}
for (const [key, value] of Object.entries(catalog.helpers ?? {})) {
  if (!allowlist.has(key) && wordCount(value) > 12) {
    violations.push(`helper "${key}" exceeds 12 words (${wordCount(value)}): "${value}"`);
  }
}

const publicSources = ["app/src/app", "app/src/components", "crm/src/app", "crm/src/components"];
const unfinished = /\b(?:coming soon|photo soon|media soon|lorem ipsum)\b|>\s*TODO\b|\bhref\s*=\s*["']#["']/i;

for (const directory of publicSources) {
  const absoluteDirectory = path.join(ROOT, directory);
  if (!fs.existsSync(absoluteDirectory)) continue;
  for (const file of fs.readdirSync(absoluteDirectory, { recursive: true })) {
    if (!/\.[cm]?[jt]sx?$/.test(file) || /(?:\.test|\.spec)\./.test(file)) continue;
    const relativeFile = path.join(directory, file);
    const lines = fs.readFileSync(path.join(ROOT, relativeFile), "utf8").split("\n");
    for (const [index, line] of lines.entries()) {
      if (unfinished.test(line)) violations.push(`unfinished public copy or dead link in ${relativeFile}:${index + 1}`);
    }
  }
}

if (violations.length > 0) {
  console.error("COPY BUDGET GATE FAILED:\n" + violations.map((v) => `  - ${v}`).join("\n"));
  process.exit(1);
}

console.log("check-copy: PASS");
